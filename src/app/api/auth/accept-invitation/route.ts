import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signSessionToken } from "@/lib/auth";
import { UserRole } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const { token, fullName, password, phone, avatarUrl } = await req.json();

    if (!token || !fullName || !password) {
      return NextResponse.json(
        { error: "Token, full name, and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long" },
        { status: 400 }
      );
    }

    // Verify invitation
    const invitation = await prisma.invitation.findUnique({
      where: { token },
      include: { association: true },
    });

    if (!invitation) {
      return NextResponse.json(
        { error: "Invalid invitation link." },
        { status: 404 }
      );
    }

    if (invitation.status === "ACCEPTED") {
      return NextResponse.json(
        { error: "This invitation has already been accepted. Please log in directly." },
        { status: 400 }
      );
    }

    if (invitation.status === "REVOKED") {
      return NextResponse.json(
        { error: "This invitation was revoked by the administrator." },
        { status: 400 }
      );
    }

    if (new Date() > new Date(invitation.expiresAt)) {
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: "EXPIRED" },
      });
      return NextResponse.json(
        { error: "This invitation has expired (valid for 72 hours). Please request a new invitation." },
        { status: 400 }
      );
    }

    // Check if email already registered
    const existingUser = await prisma.user.findUnique({
      where: { email: invitation.email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email address already exists. Please log in." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    const ip = req.headers.get("x-forwarded-for") || req.ip || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Use transaction to ensure consistency
    const result = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: invitation.email.toLowerCase(),
          passwordHash,
          fullName: fullName.trim(),
          phone: phone?.trim() || null,
          avatarUrl: avatarUrl || null,
          role: invitation.role || "MEMBER",
          status: "ACTIVE",
          associationId: invitation.associationId,
          lastLoginAt: new Date(),
          lastLoginIp: ip,
          lastLoginDevice: userAgent,
        },
        include: { association: true },
      });

      await tx.invitation.update({
        where: { id: invitation.id },
        data: {
          status: "ACCEPTED",
          acceptedAt: new Date(),
        },
      });

      // Create session
      const sessionToken = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await tx.session.create({
        data: {
          userId: newUser.id,
          token: sessionToken,
          ipAddress: ip,
          userAgent,
          expiresAt,
        },
      });

      // Audit Log
      await tx.auditLog.create({
        data: {
          userId: newUser.id,
          associationId: invitation.associationId,
          action: "MEMBER_REGISTERED",
          details: JSON.stringify({
            invitationId: invitation.id,
            email: invitation.email,
            role: newUser.role,
          }),
          ipAddress: ip,
        },
      });

      // Welcome Notification
      await tx.notification.create({
        data: {
          userId: newUser.id,
          associationId: invitation.associationId,
          title: "Welcome to " + invitation.association.name,
          message: "Your member account is now active. You can now make deposits and view your contributions.",
          type: "SYSTEM",
        },
      });

      return { user: newUser, sessionToken };
    });

    // Sign JWT token
    const tokenPayload = await signSessionToken({
      id: result.user.id,
      email: result.user.email,
      fullName: result.user.fullName,
      role: result.user.role as UserRole,
      status: "ACTIVE",
      avatarUrl: result.user.avatarUrl,
      phone: result.user.phone,
      associationId: result.user.associationId,
      associationName: result.user.association?.name,
      associationCode: result.user.association?.code,
      sessionId: result.sessionToken,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: result.user.id,
        email: result.user.email,
        fullName: result.user.fullName,
        role: result.user.role,
        associationId: result.user.associationId,
        associationName: result.user.association?.name,
      },
    });

    response.cookies.set("app_session_token", tokenPayload, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    console.error("Accept invitation error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to accept invitation" },
      { status: 500 }
    );
  }
}
