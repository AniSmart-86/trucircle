import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN") || !user.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "15", 10);
    const skip = (page - 1) * limit;

    const where: any = {
      associationId: user.associationId,
    };

    if (status && status !== "ALL") {
      where.status = status;
    }
    if (categoryId && categoryId !== "ALL") {
      where.categoryId = categoryId;
    }
    if (search) {
      where.OR = [
        { transactionRef: { contains: search, mode: "insensitive" } },
        { externalRef: { contains: search, mode: "insensitive" } },
        { member: { fullName: { contains: search, mode: "insensitive" } } },
        { member: { email: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [total, deposits] = await Promise.all([
      prisma.paymentSubmission.count({ where }),
      prisma.paymentSubmission.findMany({
        where,
        include: {
          member: {
            select: { id: true, fullName: true, email: true, phone: true, avatarUrl: true },
          },
          category: true,
          reviewedBy: {
            select: { id: true, fullName: true, email: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      deposits,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: any) {
    console.error("Admin deposits list error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to load deposits" },
      { status: 500 }
    );
  }
}
