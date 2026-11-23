import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const associations = await prisma.association.findMany({
      include: {
        users: {
          where: { role: "ADMIN" },
          select: { id: true, fullName: true, email: true, phone: true, status: true },
        },
        subscriptions: {
          include: { plan: true },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        _count: {
          select: {
            users: { where: { role: "MEMBER" } },
            deposits: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = associations.map((a: any) => ({
      id: a.id,
      name: a.name,
      code: a.code,
      description: a.description,
      status: a.status,
      suspensionReason: a.suspensionReason,
      suspendedAt: a.suspendedAt,
      createdAt: a.createdAt,
      administrators: a.users,
      totalMembers: a._count.users,
      totalDeposits: a._count.deposits,
      currentPlan: a.subscriptions[0]?.plan?.name || "Standard",
      planStatus: a.subscriptions[0]?.status || "ACTIVE",
    }));

    return NextResponse.json({ associations: formatted });
  } catch (err: any) {
    console.error("Superadmin associations error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load associations" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { name, code, description, adminEmail, adminName, adminPassword } = await req.json();

    if (!name || !code) {
      return NextResponse.json({ error: "Association name and unique code are required" }, { status: 400 });
    }

    const existing = await prisma.association.findFirst({
      where: { OR: [{ name: name.trim() }, { code: code.trim().toLowerCase() }] },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An association with this name or code already exists." },
        { status: 400 }
      );
    }

    const newAssociation = await prisma.association.create({
      data: {
        name: name.trim(),
        code: code.trim().toLowerCase(),
        description: description?.trim() || null,
        status: "ACTIVE",
      },
    });

    // Create default contribution categories
    await prisma.contributionCategory.createMany({
      data: [
        {
          associationId: newAssociation.id,
          name: "Monthly Contribution",
          description: "Regular monthly group contribution",
          targetAmount: 10000,
          frequency: "MONTHLY",
          isMandatory: true,
        },
        {
          associationId: newAssociation.id,
          name: "Meeting Fee",
          description: "General meeting attendance and refreshments fee",
          targetAmount: 1000,
          frequency: "MONTHLY",
          isMandatory: false,
        },
        {
          associationId: newAssociation.id,
          name: "Member Welfare & Support",
          description: "Support fund for weddings, child naming, and celebrations",
          targetAmount: 5000,
          frequency: "ONE_OFF",
          isMandatory: false,
        },
      ],
    });

    return NextResponse.json({ success: true, association: newAssociation });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to create association" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { id, action, reason } = await req.json(); // action: "SUSPEND" | "REACTIVATE"

    const association = await prisma.association.findUnique({ where: { id } });
    if (!association) {
      return NextResponse.json({ error: "Association not found" }, { status: 404 });
    }

    if (action === "SUSPEND") {
      if (!reason) {
        return NextResponse.json({ error: "Suspension reason is required." }, { status: 400 });
      }

      await prisma.$transaction(async (tx: any) => {
        await tx.association.update({
          where: { id },
          data: {
            status: "SUSPENDED",
            suspensionReason: reason.trim(),
            suspendedAt: new Date(),
          },
        });

        // Revoke active sessions for all members and admins of this association
        const users = await tx.user.findMany({ where: { associationId: id }, select: { id: true } });
        const userIds = users.map((u: any) => u.id);
        await tx.session.updateMany({
          where: { userId: { in: userIds }, isRevoked: false },
          data: { isRevoked: true },
        });

        await tx.auditLog.create({
          data: {
            userId: user.id,
            associationId: id,
            action: "ASSOCIATION_SUSPENDED",
            details: JSON.stringify({ associationName: association.name, reason: reason.trim() }),
          },
        });
      });

      return NextResponse.json({
        success: true,
        message: `${association.name} workspace has been suspended without deleting any historical data.`,
      });
    } else if (action === "REACTIVATE") {
      await prisma.$transaction(async (tx: any) => {
        await tx.association.update({
          where: { id },
          data: {
            status: "ACTIVE",
            suspensionReason: null,
            suspendedAt: null,
          },
        });

        await tx.auditLog.create({
          data: {
            userId: user.id,
            associationId: id,
            action: "ASSOCIATION_REACTIVATED",
            details: JSON.stringify({ associationName: association.name }),
          },
        });
      });

      return NextResponse.json({
        success: true,
        message: `${association.name} workspace has been reactivated.`,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update association" },
      { status: 500 }
    );
  }
}
