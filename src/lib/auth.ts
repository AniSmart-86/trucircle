import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { prisma } from "./prisma";
import { SessionUser, UserRole } from "@/types";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "multi-tenant-saas-super-secure-key-2026"
);

const SESSION_COOKIE_NAME = "app_session_token";
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days in seconds

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionUser): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(JWT_SECRET);
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

export async function getSessionUser(req?: NextRequest): Promise<SessionUser | null> {
  let token: string | undefined;

  if (req) {
    token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      const authHeader = req.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      }
    }
  } else {
    try {
      const cookieStore = await cookies();
      token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    } catch {
      return null;
    }
  }

  if (!token) return null;

  const sessionData = await verifySessionToken(token);
  if (!sessionData) return null;

  // Verify against database to ensure account is not suspended or session revoked
  try {
    const user = await prisma.user.findUnique({
      where: { id: sessionData.id },
      include: { association: true },
    });

    if (!user || user.status === "SUSPENDED" || user.status === "DEACTIVATED") {
      return null;
    }

    if (user.association && user.association.status === "SUSPENDED" && user.role !== "SUPERADMIN") {
      return null;
    }

    return {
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
    };
  } catch (err) {
    console.error("Error verifying user session:", err);
    return sessionData; // Fallback to token if DB connection is transiently busy
  }
}

export async function setSessionCookie (token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Tenant Isolation Helper: Verifies user has access to specified association
 */
export function checkTenantAccess(user: SessionUser, targetAssociationId?: string | null): boolean {
  if (user.role === "SUPERADMIN") return true;
  if (!targetAssociationId || !user.associationId) return false;
  return user.associationId === targetAssociationId;
}
