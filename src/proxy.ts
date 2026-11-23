import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "multi-tenant-saas-super-secure-key-2026"
);

const SESSION_COOKIE_NAME = "app_session_token";

interface TokenPayload {
  id: string;
  email: string;
  fullName: string;
  role: "SUPERADMIN" | "ADMIN" | "MEMBER";
  status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED" | "PENDING_INVITATION";
  associationId?: string | null;
  associationName?: string | null;
}

/**
 * Proxy and Route Protection for Akawo Multi-Tenant SaaS.
 * Intercepts requests, validates authentication tokens, checks roles,
 * and redirects unauthorized access seamlessly.
 */
export async function proxy(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;

  // Ignore static assets, api routes that don't need middleware, Next internal files
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.startsWith("/api/upload") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  let sessionUser: TokenPayload | null = null;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      sessionUser = payload as unknown as TokenPayload;
    } catch {
      sessionUser = null;
    }
  }

  const isSuperadminRoute = pathname.startsWith("/superadmin");
  const isAdminRoute = pathname.startsWith("/admin");
  const isMemberRoute = pathname.startsWith("/member");
  const isAuthRoute = pathname === "/login" || pathname === "/register";

  // 1. If accessing Login or Register while already authenticated, redirect to appropriate dashboard
  if (isAuthRoute && sessionUser) {
    if (sessionUser.status === "ACTIVE") {
      if (sessionUser.role === "SUPERADMIN") {
        return NextResponse.redirect(new URL("/superadmin/dashboard", req.url));
      }
      if (sessionUser.role === "ADMIN") {
        return NextResponse.redirect(new URL("/admin/dashboard", req.url));
      }
      return NextResponse.redirect(new URL("/member/dashboard", req.url));
    }
  }

  // 2. Protected Routes: /superadmin, /admin, /member
  if (isSuperadminRoute || isAdminRoute || isMemberRoute) {
    // If not authenticated, redirect to login
    if (!sessionUser) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check account status
    if (sessionUser.status === "SUSPENDED") {
      const suspendedUrl = new URL("/login", req.url);
      suspendedUrl.searchParams.set("error", "Your account has been suspended. Please contact your administrator.");
      const response = NextResponse.redirect(suspendedUrl);
      response.cookies.delete(SESSION_COOKIE_NAME);
      return response;
    }

    // Role-based route protection
    // A. Superadmin route
    if (isSuperadminRoute && sessionUser.role !== "SUPERADMIN") {
      if (sessionUser.role === "ADMIN") {
        return NextResponse.redirect(new URL("/admin/dashboard", req.url));
      }
      return NextResponse.redirect(new URL("/member/dashboard", req.url));
    }

    // B. Admin route
    if (isAdminRoute && sessionUser.role !== "ADMIN" && sessionUser.role !== "SUPERADMIN") {
      return NextResponse.redirect(new URL("/member/dashboard", req.url));
    }

    // C. Member route
    if (isMemberRoute && sessionUser.role === "SUPERADMIN") {
      return NextResponse.redirect(new URL("/superadmin/dashboard", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/superadmin/:path*",
    "/admin/:path*",
    "/member/:path*",
    "/login",
    "/register",
  ],
};

export default proxy;
