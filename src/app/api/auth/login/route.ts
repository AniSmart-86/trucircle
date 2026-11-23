import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signSessionToken, setSessionCookie } from "@/lib/auth";
import { UserRole } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { association: true },
    });

    if (!user) {
      // Record failed login attempt
      await prisma.loginActivity.create({
        data: {
          email: normalizedEmail,
          status: "FAILED",
          ipAddress: ip,
          userAgent,
        },
      });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Verify Password
    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      await prisma.loginActivity.create({
        data: {
          userId: user.id,
          email: normalizedEmail,
          associationId: user.associationId,
          status: "FAILED",
          ipAddress: ip,
          userAgent,
        },
      });
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Check account status
    if (user.status === "SUSPENDED") {
      return NextResponse.json(
        {
          error: `Your account has been suspended. Reason: ${
            user.suspensionReason || "Contact your association administrator."
          }`,
        },
        { status: 403 }
      );
    }

    if (user.status === "DEACTIVATED" || user.status === "PENDING_INVITATION") {
      return NextResponse.json(
        { error: "Your account is not active. Please complete registration or contact support." },
        { status: 403 }
      );
    }

    // Check association status (unless Superadmin)
    if (user.association && user.association.status === "SUSPENDED" && user.role !== "SUPERADMIN") {
      return NextResponse.json(
        {
          error: `Your association workspace (${user.association.name}) is currently suspended. Please contact platform support.`,
        },
        { status: 403 }
      );
    }

    // Create session in database
    const sessionToken = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await prisma.session.create({
      data: {
        userId: user.id,
        token: sessionToken,
        ipAddress: ip,
        userAgent,
        expiresAt,
      },
    });

    // Update user login info
    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: ip,
        lastLoginDevice: userAgent,
      },
    });

    // Record successful login activity
    await prisma.loginActivity.create({
      data: {
        userId: user.id,
        email: normalizedEmail,
        associationId: user.associationId,
        status: "SUCCESS",
        ipAddress: ip,
        userAgent,
      },
    });

    // Sign JWT token
    const token = await signSessionToken({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role as UserRole,
      status: user.status as any,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
      associationId: user.associationId,
      associationName: user.association?.name,
      associationCode: user.association?.code,
      sessionId: sessionToken,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        associationId: user.associationId,
        associationName: user.association?.name,
      },
    });

    // Set cookie
    response.cookies.set("app_session_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err: any) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
