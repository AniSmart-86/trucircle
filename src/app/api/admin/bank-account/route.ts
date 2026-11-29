import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET – fetch current bank account details
export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const association = await prisma.association.findUnique({
      where: { id: user.associationId },
      select: { bankName: true, accountName: true, accountNumber: true, bankNote: true },
    });

    return NextResponse.json({ bankAccount: association });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to load bank account" }, { status: 500 });
  }
}

// PATCH – update bank account details
export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user || !user.associationId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const { bankName, accountName, accountNumber, bankNote } = await req.json();

    if (!bankName?.trim() || !accountName?.trim() || !accountNumber?.trim()) {
      return NextResponse.json(
        { error: "Bank name, account name, and account number are required." },
        { status: 400 }
      );
    }

    // Basic account number validation (8-10 digits for Nigeria)
    const cleaned = accountNumber.replace(/\s/g, "");
    if (!/^\d{8,12}$/.test(cleaned)) {
      return NextResponse.json(
        { error: "Account number must be 8–12 digits." },
        { status: 400 }
      );
    }

    const updated = await prisma.association.update({
      where: { id: user.associationId },
      data: {
        bankName: bankName.trim(),
        accountName: accountName.trim(),
        accountNumber: cleaned,
        bankNote: bankNote?.trim() || null,
      },
      select: { bankName: true, accountName: true, accountNumber: true, bankNote: true },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        associationId: user.associationId,
        action: "BANK_ACCOUNT_UPDATED",
        details: JSON.stringify({ bankName: updated.bankName, accountName: updated.accountName }),
      },
    });

    return NextResponse.json({ success: true, bankAccount: updated, message: "Bank account details updated." });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Failed to update bank account" }, { status: 500 });
  }
}
