"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { formatNaira } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import {
  CheckCheck,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Receipt,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { format } from "date-fns";
import * as XLSX from "xlsx";

export default function AdminDepositsPage() {
  const [deposits, setDeposits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Review Modal State
  const [reviewDeposit, setReviewDeposit] = useState<any | null>(null);
  const [reviewAction, setReviewAction] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [reviewNotes, setReviewNotes] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Full Receipt Inspection Modal
  const [inspectedReceiptUrl, setInspectedReceiptUrl] = useState<string | null>(null);

  const fetchDeposits = () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      limit: "15",
      status: statusFilter,
      search,
    });

    fetch(`/api/admin/deposits?${params.toString()}`)
      .then((r) => r.json())
      .then((res) => {
        setDeposits(res.deposits || []);
        if (res.pagination) {
          setTotalPages(res.pagination.totalPages || 1);
          setTotal(res.pagination.total || 0);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDeposits();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchDeposits();
  };

  const handleOpenReview = (deposit: any, action: "APPROVE" | "REJECT") => {
    setReviewDeposit(deposit);
    setReviewAction(action);
    setReviewNotes("");
    setReviewError(null);
  };

  const handleSubmitReview = async () => {
    if (reviewAction === "REJECT" && !reviewNotes.trim()) {
      setReviewError("Please provide a rejection reason.");
      return;
    }

    setIsSubmittingReview(true);
    setReviewError(null);

    try {
      const res = await fetch(`/api/admin/deposits/${reviewDeposit.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: reviewAction,
          notes: reviewNotes.trim() || undefined,
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to process review");

      setReviewDeposit(null);
      fetchDeposits();
    } catch (err: any) {
      setReviewError(err?.message || "Failed to submit review");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleExportExcel = () => {
    if (deposits.length === 0) return;
    const rows = deposits.map((d) => ({
      "Member Name": d.member?.fullName,
      "Member Email": d.member?.email,
      "Transaction ID": d.transactionRef,
      Category: d.category?.name,
      Amount: d.amount,
      "Payment Date": format(new Date(d.paymentDate), "yyyy-MM-dd"),
      "Submission Date": format(new Date(d.createdAt), "yyyy-MM-dd HH:mm"),
      Status: d.status,
      "Reviewed By": d.reviewedBy?.fullName || "N/A",
      "Review Notes": d.reviewNotes || "N/A",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Deposits");
    XLSX.writeFile(wb, `Deposits_Verification_${format(new Date(), "yyyy-MM-dd")}.xlsx`);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Deposit Verification Center
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Verify submitted payment receipts, confirm deposits, and record immutable ledger credits.
            </p>
          </div>

          <button
            onClick={handleExportExcel}
            disabled={deposits.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Deposits (XLSX)</span>
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Member Name, Email, or Transaction ID..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-hidden"
            />
          </form>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-48 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-slate-900"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending Verification</option>
            <option value="APPROVED">Approved Only</option>
            <option value="REJECTED">Rejected Only</option>
          </select>
        </div>

        {/* Deposits Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 border-b border-slate-200/80 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Member Name</th>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Payment Date</th>
                  <th className="py-3 px-4">Receipt</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deposits.map((dep) => (
                  <tr key={dep.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">{dep.member?.fullName}</span>
                      <span className="text-[10px] text-slate-400">{dep.member?.email}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {dep.transactionRef}
                      {dep.isResubmission && (
                        <span className="block text-[9px] text-amber-600 font-sans font-medium">
                          (Resubmission)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {dep.category?.name}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {formatNaira(dep.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {format(new Date(dep.paymentDate), "MMM d, yyyy")}
                    </td>
                    <td className="py-3.5 px-4">
                      {dep.receiptUrl ? (
                        <button
                          onClick={() => setInspectedReceiptUrl(dep.receiptUrl)}
                          className="inline-flex items-center gap-1 text-amber-600 font-semibold hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" /> Inspect
                        </button>
                      ) : (
                        <span className="text-slate-400 italic">None</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={dep.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {dep.status === "PENDING" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenReview(dep, "APPROVE")}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow-xs transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleOpenReview(dep, "REJECT")}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] rounded-lg transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      ) : dep.status === "APPROVED" ? (
                        <span className="text-[11px] text-slate-400 font-medium">
                          Approved by {dep.reviewedBy?.fullName?.split(" ")[0]}
                        </span>
                      ) : (
                        <span className="text-[11px] text-rose-600 font-medium truncate max-w-[100px] block">
                          Rejected: {dep.reviewNotes}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {deposits.length === 0 && !loading && (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No deposit submissions found matching criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Showing {deposits.length} of {total} submissions</span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-slate-700 px-2">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Review Dialog */}
      <Modal
        isOpen={!!reviewDeposit}
        onClose={() => setReviewDeposit(null)}
        title={reviewAction === "APPROVE" ? "Confirm Payment Approval" : "Reject Payment Submission"}
        description={`Member: ${reviewDeposit?.member?.fullName} | Ref: ${reviewDeposit?.transactionRef}`}
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          {reviewError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{reviewError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <span className="text-slate-400 block text-[10px]">Category</span>
              <span className="font-bold text-slate-800">{reviewDeposit?.category?.name}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Amount</span>
              <span className="font-black text-slate-900">{formatNaira(reviewDeposit?.amount)}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Payment Date</span>
              <span className="font-medium text-slate-700">
                {reviewDeposit?.paymentDate ? format(new Date(reviewDeposit.paymentDate), "PPP") : "N/A"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Status</span>
              <span className="font-bold text-slate-800">{reviewDeposit?.status}</span>
            </div>
          </div>

          {reviewDeposit?.receiptUrl && (
            <div className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-700">Uploaded Receipt</span>
              <button
                type="button"
                onClick={() => setInspectedReceiptUrl(reviewDeposit.receiptUrl)}
                className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-xs font-bold"
              >
                Inspect Receipt
              </button>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {reviewAction === "APPROVE" ? "Approval Notes (Optional)" : "Rejection Reason (Required)"}
            </label>
            <textarea
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder={
                reviewAction === "APPROVE"
                  ? "e.g., Transfer verified in association bank statement."
                  : "e.g., Name on transfer receipt doesn't match member record."
              }
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900"
              required={reviewAction === "REJECT"}
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setReviewDeposit(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmittingReview}
              onClick={handleSubmitReview}
              className={`px-5 py-2 rounded-xl text-white font-bold flex items-center gap-2 ${
                reviewAction === "APPROVE" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              {isSubmittingReview ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{reviewAction === "APPROVE" ? "Confirm Approval" : "Confirm Rejection"}</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Inspect Receipt Modal */}
      <Modal
        isOpen={!!inspectedReceiptUrl}
        onClose={() => setInspectedReceiptUrl(null)}
        title="Payment Receipt Inspection"
        maxWidth="lg"
      >
        <div className="flex flex-col items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={inspectedReceiptUrl || ""}
            alt="Payment Receipt"
            className="max-h-[70vh] rounded-xl object-contain border border-slate-200"
          />
        </div>
      </Modal>
    </AdminLayout>
  );
}
