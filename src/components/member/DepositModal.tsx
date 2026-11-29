"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { formatNaira, calculatePlatformFee } from "@/lib/utils";
import { Upload, CheckCircle2, AlertCircle, Loader2, FileText, Image as ImageIcon } from "lucide-react";
import confetti from "canvas-confetti";

interface Category {
  id: string;
  name: string;
  targetAmount?: number;
  description?: string | null;
}

interface DepositModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSuccess: () => void;
}

export function DepositModal({
  isOpen,
  onClose,
  categories,
  onSuccess,
}: DepositModalProps) {
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [paymentMethod, setPaymentMethod] = useState("BANK_TRANSFER");
  const [description, setDescription] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Set default category without auto-attaching any amount
  useEffect(() => {
    if (categories.length > 0 && !categoryId) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const handleCategoryChange = (catId: string) => {
    setCategoryId(catId);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
      setError("Only JPG, PNG, and PDF receipt files are supported.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Receipt file must be under 5MB.");
      return;
    }

    setError(null);
    setReceiptFile(file);

    // Generate local preview
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => setReceiptPreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setReceiptPreview(null);
    }
  };

  const numericAmount = parseFloat(amount) || 0;
  const selectedCat = categories.find((c) => c.id === categoryId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numericAmount <= 0) {
      setError("Please enter a valid deposit amount.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let uploadedReceiptUrl: string | null = null;

      // Upload receipt file if present
      if (receiptFile) {
        setUploadingReceipt(true);
        const formData = new FormData();
        formData.append("file", receiptFile);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || "Failed to upload receipt");
        }
        uploadedReceiptUrl = uploadData.url;
        setUploadingReceipt(false);
      }

      // Submit deposit without platform fee or transaction ref
      const res = await fetch("/api/member/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          amount: numericAmount,
          paymentDate,
          paymentMethod,
          receiptUrl: uploadedReceiptUrl,
          description: description.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Deposit submission failed");
      }

      // Confetti burst
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
      });

      onSuccess();
      onClose();
      // Reset form
      setAmount("");
      setDescription("");
      setReceiptFile(null);
      setReceiptPreview(null);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
      setUploadingReceipt(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Make a Contribution Deposit"
      description="Submit your payment details and receipt for administrator verification."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 mb-10 md:mb-0">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Contribution Category */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Contribution Category <span className="text-rose-500">*</span>
          </label>
          <select
            value={categoryId}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm font-medium focus:ring-2 focus:ring-slate-900 focus:outline-hidden transition-all"
            required
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {selectedCat?.description && (
            <p className="text-[11px] text-slate-500 mt-1">{selectedCat.description}</p>
          )}
        </div>

        {/* Amount Paid & Payment Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Amount Paid (₦) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                ₦
              </span>
              <input
                type="number"
                min="100"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="10,000"
                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-semibold focus:ring-2 focus:ring-slate-900 focus:outline-hidden transition-all"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Payment Date <span className="text-rose-500">*</span>
            </label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 text-sm font-medium focus:ring-2 focus:ring-slate-900 focus:outline-hidden transition-all"
              required
            />
          </div>
        </div>

        {/* Payment Method */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Payment Method <span className="text-rose-500">*</span>
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm font-medium focus:ring-2 focus:ring-slate-900 focus:outline-hidden transition-all"
          >
            <option value="BANK_TRANSFER">Direct Bank Transfer</option>
            <option value="USSD">USSD Transfer</option>
            <option value="CARD">Debit / Credit Card</option>
            <option value="CASH">Cash at Meeting</option>
            <option value="OTHER">Other Payment</option>
          </select>
        </div>

        {/* Upload Receipt */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Payment Receipt (JPG, PNG, PDF)
          </label>
          <div className="mt-1 flex justify-center px-4 pt-4 pb-4 border-2 border-slate-200 border-dashed rounded-xl hover:border-slate-400 transition-colors bg-white">
            <div className="space-y-1 text-center">
              {receiptPreview ? (
                <div className="flex flex-col items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={receiptPreview}
                    alt="Receipt Preview"
                    className="max-h-24 rounded-lg object-contain border border-slate-200 mb-2"
                  />
                  <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Receipt Attached ({receiptFile?.name})
                  </p>
                </div>
              ) : receiptFile ? (
                <div className="flex flex-col items-center">
                  <FileText className="w-8 h-8 text-amber-500 mb-1" />
                  <p className="text-xs text-slate-700 font-medium">{receiptFile.name}</p>
                </div>
              ) : (
                <>
                  <Upload className="mx-auto h-8 w-8 text-slate-400" />
                  <div className="flex text-xs text-slate-600 justify-center">
                    <label className="relative cursor-pointer bg-white rounded-md font-semibold text-amber-600 hover:text-amber-500 focus-within:outline-hidden">
                      <span>Upload receipt image</span>
                      <input
                        type="file"
                        className="sr-only"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={handleFileChange}
                      />
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-400">PNG, JPG or PDF up to 5MB</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Additional Description */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Description or Note (Optional)
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., November monthly due payment"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-hidden transition-all"
          />
        </div>

        {/* Submit Actions */}
        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || uploadingReceipt}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting...</span>
              </>
            ) : (
              <span>Submit Deposit</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
