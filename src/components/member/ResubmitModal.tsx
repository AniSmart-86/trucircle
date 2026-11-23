"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { formatNaira } from "@/lib/utils";
import { Upload, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import confetti from "canvas-confetti";

interface ResubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  deposit: any | null;
  onSuccess: () => void;
}

export function ResubmitModal({
  isOpen,
  onClose,
  deposit,
  onSuccess,
}: ResubmitModalProps) {
  const [amount, setAmount] = useState(deposit ? deposit.amount.toString() : "");
  const [paymentDate, setPaymentDate] = useState(
    deposit ? new Date(deposit.paymentDate).toISOString().split("T")[0] : ""
  );
  const [paymentMethod, setPaymentMethod] = useState(deposit?.paymentMethod || "BANK_TRANSFER");
  const [description, setDescription] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(deposit?.receiptUrl || null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!deposit) return null;

  const numericAmount = parseFloat(amount) || 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
      setError("Only JPG, PNG, and PDF files are supported.");
      return;
    }

    setReceiptFile(file);
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setReceiptPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) {
      setError("Please enter a valid contribution amount.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let finalReceiptUrl = deposit?.receiptUrl || null;

      if (receiptFile) {
        const formData = new FormData();
        formData.append("file", receiptFile);
        const upRes = await fetch("/api/upload", { method: "POST", body: formData });
        const upData = await upRes.json();
        if (!upRes.ok) throw new Error(upData.error || "Failed to upload new receipt");
        finalReceiptUrl = upData.url;
      }

      const res = await fetch(`/api/member/deposits/${deposit.id}/resubmit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          paymentDate,
          paymentMethod,
          receiptUrl: finalReceiptUrl,
          description: description.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to resubmit deposit");

      confetti({ particleCount: 70, spread: 60 });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to resubmit payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Resubmit Payment for Verification"
      description={`Original Reference: ${deposit.transactionRef} (History Preserved)`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
          <strong>Note:</strong> Resubmitting creates a new linked submission while keeping the original rejection record. The status will return to Pending for administrator review.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Corrected Amount (₦) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              min="100"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-semibold focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Payment Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-medium focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm"
          >
            <option value="BANK_TRANSFER">Direct Bank Transfer</option>
            <option value="USSD">USSD Transfer</option>
            <option value="CARD">Debit Card</option>
            <option value="CASH">Cash at Meeting</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        {/* Upload New Receipt */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Upload New or Clearer Receipt
          </label>
          <div className="mt-1 flex justify-center px-4 pt-3 pb-3 border-2 border-slate-200 border-dashed rounded-xl bg-white">
            <div className="text-center space-y-1">
              {receiptPreview ? (
                <div className="flex flex-col items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={receiptPreview} alt="Receipt Preview" className="max-h-20 rounded-lg border mb-1" />
                  <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Receipt Attached
                  </p>
                </div>
              ) : (
                <>
                  <Upload className="mx-auto h-6 w-6 text-slate-400" />
                  <label className="cursor-pointer text-xs font-semibold text-amber-600 hover:underline">
                    <span>Select receipt image/PDF</span>
                    <input
                      type="file"
                      className="sr-only"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileChange}
                    />
                  </label>
                </>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Note on Corrections Made (Optional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Attached clearer transfer receipt showing transaction reference"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>

        <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Resubmission"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
