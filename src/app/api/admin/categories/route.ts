import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const categories = await prisma.contributionCategory.findMany({
      where: { associationId: user.associationId },
      include: {
        _count: {
          select: { deposits: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ categories });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch categories" },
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

    const {
      name,
      description,
      targetAmount,
      frequency = "MONTHLY",
      dueDate,
      isMandatory = false,
      customFeePercent,
      customFeeFixed,
    } = await req.json();

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Category name is required" }, { status: 400 });
    }

    const category = await prisma.contributionCategory.create({
      data: {
        associationId: admin.associationId,
        name: name.trim(),
        description: description?.trim() || null,
        targetAmount: parseFloat(targetAmount || "0"),
        frequency,
        dueDate: dueDate ? new Date(dueDate) : null,
        isMandatory: Boolean(isMandatory),
        customFeePercent: customFeePercent ? parseFloat(customFeePercent) : null,
        customFeeFixed: customFeeFixed ? parseFloat(customFeeFixed) : null,
        isActive: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        associationId: admin.associationId,
        action: "CATEGORY_CREATED",
        details: JSON.stringify({ categoryId: category.id, name: category.name, targetAmount: category.targetAmount }),
      },
    });

    return NextResponse.json({ success: true, category });
  } catch (err: any) {
    console.error("Create category error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to create category" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await getSessionUser(req);
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "SUPERADMIN") || !admin.associationId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const {
      id,
      name,
      description,
      targetAmount,
      frequency,
      dueDate,
      isMandatory,
      isActive,
      customFeePercent,
      customFeeFixed,
    } = await req.json();

    const existing = await prisma.contributionCategory.findUnique({
      where: { id },
    });

    if (!existing || existing.associationId !== admin.associationId) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const updated = await prisma.contributionCategory.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(targetAmount !== undefined && { targetAmount: parseFloat(targetAmount) }),
        ...(frequency && { frequency }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(isMandatory !== undefined && { isMandatory: Boolean(isMandatory) }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
        ...(customFeePercent !== undefined && { customFeePercent: customFeePercent ? parseFloat(customFeePercent) : null }),
        ...(customFeeFixed !== undefined && { customFeeFixed: customFeeFixed ? parseFloat(customFeeFixed) : null }),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        associationId: admin.associationId,
        action: "CATEGORY_UPDATED",
        details: JSON.stringify({ categoryId: id, name: updated.name, newAmount: updated.targetAmount }),
      },
    });

    return NextResponse.json({ success: true, category: updated });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update category" },
      { status: 500 }
    );
  }
}
