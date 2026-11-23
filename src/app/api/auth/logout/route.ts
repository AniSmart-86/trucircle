import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (user?.sessionId) {
      await prisma.session.updateMany({
        where: { token: user.sessionId },
        data: { isRevoked: true },
      });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.delete("app_session_token");
    return response;
  } catch (err: any) {
    const response = NextResponse.json({ success: true });
    response.cookies.delete("app_session_token");
    return response;
  }
}
