import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const meetings = await prisma.meeting.findMany({
      where: { associationId: user.associationId },
      include: {
        attendances: {
          include: { member: { select: { id: true, fullName: true, email: true } } },
        },
      },
      orderBy: { meetingDate: "desc" },
    });

    return NextResponse.json({ meetings });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load meetings" },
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

    const { title, description, meetingDate, location, meetingFee = 0 } = await req.json();

    if (!title || !meetingDate || !location) {
      return NextResponse.json(
        { error: "Title, meeting date, and location are required." },
        { status: 400 }
      );
    }

    const meeting = await prisma.meeting.create({
      data: {
        associationId: admin.associationId,
        title: title.trim(),
        description: description?.trim() || null,
        meetingDate: new Date(meetingDate),
        location: location.trim(),
        meetingFee: parseFloat(meetingFee.toString() || "0"),
      },
    });

    // Notify members
    const members = await prisma.user.findMany({
      where: { associationId: admin.associationId, role: "MEMBER", status: "ACTIVE" },
      select: { id: true },
    });

    for (const m of members) {
      await prisma.notification.create({
        data: {
          userId: m.id,
          associationId: admin.associationId,
          title: "Upcoming Meeting Scheduled",
          message: `${title.trim()} scheduled for ${new Date(meetingDate).toLocaleDateString()} at ${location.trim()}.`,
          type: "ANNOUNCEMENT",
        },
      });
    }

    return NextResponse.json({ success: true, meeting });
  } catch (err: any) {
    console.error("Create meeting error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create meeting" },
      { status: 500 }
    );
  }
}
