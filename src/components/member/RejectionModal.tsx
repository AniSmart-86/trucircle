"use client";

import React from "react";
import { Modal } from "@/components/ui/Modal";
import { formatNaira } from "@/lib/utils";
import { AlertTriangle, Calendar, FileText, ArrowRight } from "lucide-react";
import { format } from "date-fns";

interface RejectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  deposit: any | null;
  onOpenResubmit: (deposit: any) => void;
}

export function RejectionModal({
  isOpen,
  onClose,
  deposit,
  onOpenResubmit,
}: RejectionModalProps) {
  if (!deposit) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Deposit Rejection Details"
      description={`Transaction Ref: ${deposit.transactionRef}`}
      maxWidth="md"
    >
      <div className="space-y-4">
        {/* Warning Banner */}
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-rose-900">Payment Was Not Approved</h4>
            <p className="mt-0.5 text-rose-700">
              The association administrator reviewed this deposit and required adjustments. Your payment history remains intact.
            </p>
          </div>
        </div>

        {/* Rejection Reason Card */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Administrator's Rejection Reason
          </span>
          <p className="text-sm font-semibold text-slate-900 whitespace-pre-wrap">
            {deposit.reviewNotes || "No specific reason provided by administrator."}
          </p>
          {deposit.reviewedAt && (
            <div className="pt-2 flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="w-3.5 h-3.5" />
              <span>Reviewed on {format(new Date(deposit.reviewedAt), "PPP p")}</span>
            </div>
          )}
        </div>

        {/* Deposit Summary */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px]">Category</span>
            <span className="font-semibold text-slate-800">{deposit.category?.name || "Contribution"}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Amount Paid</span>
            <span className="font-bold text-slate-900">{formatNaira(deposit.amount)}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Payment Date</span>
            <span className="font-medium text-slate-700">{format(new Date(deposit.paymentDate), "PP")}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Method</span>
            <span className="font-medium text-slate-700">{deposit.paymentMethod}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenResubmit(deposit);
            }}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>Resubmit Corrected Payment</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
