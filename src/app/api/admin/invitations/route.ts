import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendEmail, generateInvitationEmail } from "@/lib/email";
import crypto from "crypto";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN") || !user.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const [invitations, activeSubscription, memberCount, pendingCount] = await Promise.all([
      prisma.invitation.findMany({
        where: { associationId: user.associationId },
        include: {
          invitedBy: { select: { fullName: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.subscription.findFirst({
        where: {
          associationId: user.associationId,
          status: "ACTIVE",
          currentPeriodEnd: { gt: new Date() },
        },
      }),
      prisma.user.count({
        where: {
          associationId: user.associationId,
          role: "MEMBER",
          status: { not: "DEACTIVATED" },
        },
      }),
      prisma.invitation.count({
        where: {
          associationId: user.associationId,
          status: "PENDING",
          expiresAt: { gt: new Date() },
        },
      }),
    ]);

    const isSubscribed = Boolean(activeSubscription);
    const freeLimit = 10;
    const canInvite = isSubscribed || memberCount + pendingCount < freeLimit;

    return NextResponse.json({
      invitations,
      subscriptionInfo: {
        isSubscribed,
        memberCount,
        pendingCount,
        totalUsed: memberCount + pendingCount,
        freeLimit,
        canInvite,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch invitations" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getSessionUser(req);
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "SUPERADMIN") || !admin.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { email, fullName, role = "MEMBER" } = await req.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "A valid email address is required" }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if user already exists in this association or globally
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "A user with this email address is already registered." },
        { status: 400 }
      );
    }

    // Check for pending active invitation
    const existingInvite = await prisma.invitation.findFirst({
      where: {
        email: normalizedEmail,
        associationId: admin.associationId,
        status: "PENDING",
        expiresAt: { gt: new Date() },
      },
    });

    if (existingInvite) {
      return NextResponse.json(
        { error: "An active pending invitation already exists for this email address." },
        { status: 400 }
      );
    }

    const association = await prisma.association.findUnique({
      where: { id: admin.associationId },
    });

    if (!association) {
      return NextResponse.json({ error: "Association not found" }, { status: 404 });
    }

    // Check Free Plan member limit (maximum 10 members free)
    const activeSub = await prisma.subscription.findFirst({
      where: {
        associationId: admin.associationId,
        status: "ACTIVE",
        currentPeriodEnd: { gt: new Date() },
      },
    });

    if (!activeSub) {
      const [memberCount, pendingInviteCount] = await Promise.all([
        prisma.user.count({
          where: {
            associationId: admin.associationId,
            role: "MEMBER",
            status: { not: "DEACTIVATED" },
          },
        }),
        prisma.invitation.count({
          where: {
            associationId: admin.associationId,
            status: "PENDING",
            expiresAt: { gt: new Date() },
          },
        }),
      ]);

      const totalUsed = memberCount + pendingInviteCount;
      const FREE_LIMIT = 10;

      if (totalUsed >= FREE_LIMIT) {
        return NextResponse.json(
          {
            error: `Free plan limit reached (${FREE_LIMIT} members). You currently have ${memberCount} active member(s) and ${pendingInviteCount} pending invitation(s). Upgrade to the Yearly Subscription to invite unlimited members.`,
            requiresUpgrade: true,
            totalUsed,
            freeLimit: FREE_LIMIT,
          },
          { status: 403 }
        );
      }
    }

    // Generate secure 72-hour token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72 hours

    const invitation = await prisma.invitation.create({
      data: {
        token,
        email: normalizedEmail,
        fullName: fullName?.trim() || null,
        role,
        associationId: admin.associationId,
        invitedByUserId: admin.id,
        expiresAt,
        status: "PENDING",
      },
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        associationId: admin.associationId,
        action: "INVITATION_SENT",
        details: JSON.stringify({
          invitationId: invitation.id,
          recipientEmail: normalizedEmail,
          role,
        }),
      },
    });

    // Send invitation email via Resend
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const inviteUrl = `${baseUrl}/accept-invitation/${token}`;
    const emailHtml = generateInvitationEmail(association.name, inviteUrl, admin.fullName);

    await sendEmail({
      to: normalizedEmail,
      subject: `Invitation to join ${association.name}`,
      html: emailHtml,
    });

    return NextResponse.json({
      success: true,
      invitation,
      inviteUrl,
      message: `Invitation successfully sent to ${normalizedEmail} (valid for 72 hours).`,
    });
  } catch (err: any) {
    console.error("Invite member error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to send invitation" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await getSessionUser(req);
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "SUPERADMIN") || !admin.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { id, action } = await req.json(); // action: "REVOKE"

    if (action === "REVOKE") {
      const invite = await prisma.invitation.findUnique({ where: { id } });
      if (!invite || invite.associationId !== admin.associationId) {
        return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
      }

      const revoked = await prisma.invitation.update({
        where: { id },
        data: { status: "REVOKED" },
      });

      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          associationId: admin.associationId,
          action: "INVITATION_REVOKED",
          details: JSON.stringify({ invitationId: id, email: invite.email }),
        },
      });

      return NextResponse.json({ success: true, invitation: revoked });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update invitation" },
      { status: 500 }
    );
  }
}
