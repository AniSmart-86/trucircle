import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format numbers into Nigerian Naira (₦) currency display
 */
export function formatNaira(amount: number | string | null | undefined): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount ?? 0;
  if (isNaN(num)) return "₦0.00";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(num)
    .replace("NGN", "₦");
}

/**
 * Generate unique transaction reference (e.g. TXN-202611-ABC123)
 */
export function generateTxnRef(): string {
  const dateStr = new Date().toISOString().slice(0, 7).replace("-", "");
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TXN-${dateStr}-${rand}`;
}

/**
 * Generate unique deduction reference (e.g. DED-202611-ABC123)
 */
export function generateDeductionRef(): string {
  const dateStr = new Date().toISOString().slice(0, 7).replace("-", "");
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `DED-${dateStr}-${rand}`;
}

/**
 * Calculate platform fee based on association settings
 */
export function calculatePlatformFee(
  amount: number,
  feePercent: number = 1.5,
  feeFixed: number = 50.0
): { platformFee: number; totalAmount: number } {
  const percentFee = (amount * feePercent) / 100;
  const platformFee = Math.round((percentFee + feeFixed) * 100) / 100;
  const totalAmount = Math.round((amount + platformFee) * 100) / 100;
  return { platformFee, totalAmount };
}
