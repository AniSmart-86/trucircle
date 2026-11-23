import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const announcements = await prisma.announcement.findMany({
      where: { associationId: user.associationId },
      include: {
        author: { select: { fullName: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ announcements });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load announcements" },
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

    const { title, content, priority = "NORMAL" } = await req.json();

    if (!title || !content) {
      return NextResponse.json(
        { error: "Title and content are required." },
        { status: 400 }
      );
    }

    const announcement = await prisma.announcement.create({
      data: {
        associationId: admin.associationId,
        authorId: admin.id,
        title: title.trim(),
        content: content.trim(),
        priority,
      },
    });

    // Broadcast in-app notification to all association members
    const members = await prisma.user.findMany({
      where: { associationId: admin.associationId, status: "ACTIVE" },
      select: { id: true },
    });

    for (const m of members) {
      await prisma.notification.create({
        data: {
          userId: m.id,
          associationId: admin.associationId,
          title: `Announcement: ${title.trim()}`,
          message: content.trim(),
          type: "ANNOUNCEMENT",
          link: "/member/dashboard",
        },
      });
    }

    return NextResponse.json({ success: true, announcement });
  } catch (err: any) {
    console.error("Create announcement error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to publish announcement" },
      { status: 500 }
    );
  }
}
