import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signSessionToken } from "@/lib/auth";
import { UserRole } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const { associationName, fullName, email, phone, password } = await req.json();

    if (!associationName || !associationName.trim()) {
      return NextResponse.json(
        { error: "Association or organization name is required." },
        { status: 400 }
      );
    }

    if (!fullName || !fullName.trim()) {
      return NextResponse.json(
        { error: "Admin full name is required." },
        { status: 400 }
      );
    }

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedAssocName = associationName.trim();
    const trimmedFullName = fullName.trim();
    const trimmedPhone = phone ? phone.trim() : null;

    // Check if email is already taken
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email address already exists. Please sign in instead." },
        { status: 400 }
      );
    }

    // Generate unique slug for association
    let baseCode = trimmedAssocName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    if (!baseCode || baseCode.length < 2) {
      baseCode = "akawo-group";
    }

    // Ensure uniqueness of code
    const existingAssoc = await prisma.association.findFirst({
      where: {
        OR: [{ name: trimmedAssocName }, { code: baseCode }],
      },
    });

    const finalCode = existingAssoc
      ? `${baseCode}-${Math.random().toString(36).substring(2, 6)}`
      : baseCode;

    const passwordHash = await hashPassword(password);
    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Transaction to create Association, Admin User, Categories, and Session
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Create Association (Free plan default: up to 10 members)
      const association = await tx.association.create({
        data: {
          name: trimmedAssocName,
          code: finalCode,
          description: `${trimmedAssocName} contribution and welfare group workspace on Akawo.`,
          currency: "NGN",
          currencySymbol: "₦",
          status: "ACTIVE",
          platformFeePercent: 0,
          platformFeeFixed: 0,
          maxMembers: 10,
        },
      });

      // 2. Create Admin User
      const newAdmin = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          fullName: trimmedFullName,
          phone: trimmedPhone,
          role: "ADMIN",
          status: "ACTIVE",
          associationId: association.id,
          lastLoginAt: new Date(),
          lastLoginIp: ip,
          lastLoginDevice: userAgent,
        },
      });

      // 3. Create Default Contribution Categories for this Association (No amount attached)
      await tx.contributionCategory.createMany({
        data: [
          {
            associationId: association.id,
            name: "Daily contribution",
            description: "Daily voluntary contributions and savings",
            targetAmount: 0,
            frequency: "DAILY",
            isMandatory: false,
            isActive: true,
          },
          {
            associationId: association.id,
            name: "Monthly Contribution",
            description: "Regular monthly contributions and support funds",
            targetAmount: 0,
            frequency: "MONTHLY",
            isMandatory: false,
            isActive: true,
          },
          {
            associationId: association.id,
            name: "Meeting Fee",
            description: "General meeting attendance dues and refreshments",
            targetAmount: 0,
            frequency: "MONTHLY",
            isMandatory: false,
            isActive: true,
          },
          {
            associationId: association.id,
            name: "Welfare & Support Fund",
            description: "Celebrations, weddings, childbirth, and welfare support",
            targetAmount: 0,
            frequency: "ONE_OFF",
            isMandatory: false,
            isActive: true,
          },
        ],
      });

      // 4. Create Session (30 days)
      const sessionToken = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      await tx.session.create({
        data: {
          userId: newAdmin.id,
          token: sessionToken,
          ipAddress: ip,
          userAgent,
          expiresAt,
        },
      });

      // 5. Create Audit Log
      await tx.auditLog.create({
        data: {
          userId: newAdmin.id,
          associationId: association.id,
          action: "ASSOCIATION_AND_ADMIN_REGISTERED",
          details: JSON.stringify({
            associationName: association.name,
            associationCode: association.code,
            adminEmail: newAdmin.email,
          }),
          ipAddress: ip,
        },
      });

      // 6. Record Login Activity
      await tx.loginActivity.create({
        data: {
          userId: newAdmin.id,
          email: normalizedEmail,
          associationId: association.id,
          status: "SUCCESS",
          ipAddress: ip,
          userAgent,
        },
      });

      return { association, admin: newAdmin, sessionToken };
    });

    // Sign JWT Session Token
    const token = await signSessionToken({
      id: result.admin.id,
      email: result.admin.email,
      fullName: result.admin.fullName,
      role: "ADMIN",
      status: "ACTIVE",
      avatarUrl: result.admin.avatarUrl,
      phone: result.admin.phone,
      associationId: result.association.id,
      associationName: result.association.name,
      associationCode: result.association.code,
      sessionId: result.sessionToken,
    });

    const response = NextResponse.json({
      success: true,
      redirectUrl: "/admin/dashboard",
      message: `Welcome to Akawo! Your association workspace "${result.association.name}" has been created. You can now invite members.`,
      user: {
        id: result.admin.id,
        email: result.admin.email,
        fullName: result.admin.fullName,
        role: "ADMIN",
        associationId: result.association.id,
        associationName: result.association.name,
      },
    });

    // Set secure HTTP-only cookie
    response.cookies.set("app_session_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    console.error("Registration error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to complete registration" },
      { status: 500 }
    );
  }
}
