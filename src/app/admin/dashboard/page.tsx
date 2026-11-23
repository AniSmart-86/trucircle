"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { formatNaira } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import Link from "next/link";
import {
  Wallet,
  Users,
  CheckCheck,
  Clock,
  XCircle,
  Coins,
  MinusCircle,
  CalendarDays,
  ArrowRight,
  Receipt,
  Eye,
  Megaphone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CreditCard,
} from "lucide-react";
import { format } from "date-fns";

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState("all_time");

  // Approval / Rejection Modal State
  const [reviewDeposit, setReviewDeposit] = useState<any | null>(null);
  const [reviewAction, setReviewAction] = useState<"APPROVE" | "REJECT">("APPROVE");
  const [reviewNotes, setReviewNotes] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const fetchDashboard = () => {
    setLoading(true);
    fetch(`/api/admin/dashboard?dateRange=${dateRange}`)
      .then((r) => r.json())
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDashboard();
  }, [dateRange]);

  const handleOpenReview = (deposit: any, action: "APPROVE" | "REJECT") => {
    setReviewDeposit(deposit);
    setReviewAction(action);
    setReviewNotes("");
    setReviewError(null);
  };

  const handleSubmitReview = async () => {
    if (reviewAction === "REJECT" && !reviewNotes.trim()) {
      setReviewError("Please provide a reason for rejecting this deposit.");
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
      if (!res.ok) throw new Error(resData.error || "Failed to submit review");

      setReviewDeposit(null);
      fetchDashboard();
    } catch (err: any) {
      setReviewError(err?.message || "Failed to process review");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const overview = data?.overview;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Top Header with Date Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Administrative Financial Overview
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Association financial records, deposit verification queue, and member contributions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Filter Range:</span>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-slate-900"
            >
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="this_year">This Year</option>
              <option value="all_time">All Time</option>
            </select>
          </div>
        </div>

        {/* 8 Financial Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Total Group Contributions */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Group Contributions
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              {formatNaira(overview?.totalGroupContributions || 0)}
            </h3>
            <span className="text-[10px] text-emerald-600 font-semibold block">
              {overview?.totalApprovedDeposits || 0} approved deposits
            </span>
          </div>

          {/* 2. Total Members */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Total Members
              </span>
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              {overview?.totalMembers || 0}
            </h3>
            <Link href="/admin/members" className="text-[10px] text-blue-600 font-semibold hover:underline block">
              Manage member profiles →
            </Link>
          </div>

          {/* 3. Total Pending Deposits */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Pending Deposits
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-xl font-extrabold text-amber-600">
              {overview?.totalPendingDeposits || 0}
            </h3>
            <Link href="/admin/deposits" className="text-[10px] text-amber-600 font-semibold hover:underline block">
              Verify pending queue →
            </Link>
          </div>

          {/* 4. Total Rejected Deposits */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Rejected Deposits
              </span>
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-xl font-extrabold text-rose-600">
              {overview?.totalRejectedDeposits || 0}
            </h3>
            <span className="text-[10px] text-slate-400 block">Preserved in history</span>
          </div>

          {/* 5. Subscription Status */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Subscription Tier
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              {overview?.isSubscribed ? "Yearly Unlimited" : "Free Plan"}
            </h3>
            <Link href="/admin/subscription" className="text-[10px] text-amber-600 font-semibold hover:underline block">
              {overview?.isSubscribed ? "Manage Subscription →" : "Upgrade to Unlimited (₦5,000) →"}
            </Link>
          </div>

          {/* 6. Total Deductions */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Total Deductions
              </span>
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <MinusCircle className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              {formatNaira(overview?.totalDeductions || 0)}
            </h3>
            <Link href="/admin/deductions" className="text-[10px] text-rose-600 font-semibold hover:underline block">
              View deduction ledger →
            </Link>
          </div>

          {/* 7. Total Meeting Fees */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Meeting Fees
              </span>
              <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                <CalendarDays className="w-4 h-4" />
              </div>
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              {formatNaira(overview?.totalMeetingFees || 0)}
            </h3>
            <span className="text-[10px] text-slate-400 block">Attendance fees collected</span>
          </div>

          {/* 8. Net Group Funds */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                Net Available Funds
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center font-bold">
                ₦
              </div>
            </div>
            <h3 className="text-xl font-black text-amber-400">
              {formatNaira(overview?.netGroupFunds || 0)}
            </h3>
            <span className="text-[10px] text-slate-300 block">Contributions + Meetings - Deductions</span>
          </div>
        </div>

        {/* Pending Deposit Verification Queue */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-amber-600" />
              <h3 className="text-base font-bold text-slate-900">
                Deposit Verification Queue ({data?.pendingQueue?.length || 0})
              </h3>
            </div>
            <Link
              href="/admin/deposits"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1"
            >
              <span>View All Submissions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2.5 px-3">Member</th>
                  <th className="py-2.5 px-3">Transaction ID</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Platform Fee</th>
                  <th className="py-2.5 px-3">Total</th>
                  <th className="py-2.5 px-3">Payment Date</th>
                  <th className="py-2.5 px-3">Receipt</th>
                  <th className="py-2.5 px-3 text-right">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.pendingQueue?.map((dep: any) => (
                  <tr key={dep.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {dep.member?.fullName}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-700 font-bold">
                      {dep.transactionRef}
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {dep.category?.name}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">
                      {formatNaira(dep.amount)}
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      {formatNaira(dep.platformFee)}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-emerald-700">
                      {formatNaira(dep.totalAmount)}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {format(new Date(dep.paymentDate), "MMM d, yyyy")}
                    </td>
                    <td className="py-3 px-3">
                      {dep.receiptUrl ? (
                        <a
                          href={dep.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-amber-600 font-semibold hover:underline"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </a>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenReview(dep, "APPROVE")}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg transition-colors"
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
                    </td>
                  </tr>
                ))}
                {(!data?.pendingQueue || data.pendingQueue.length === 0) && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      No pending deposits requiring verification right now!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Approve / Reject Confirmation Modal */}
      <Modal
        isOpen={!!reviewDeposit}
        onClose={() => setReviewDeposit(null)}
        title={reviewAction === "APPROVE" ? "Confirm Payment Approval" : "Reject Payment Submission"}
        description={`Transaction: ${reviewDeposit?.transactionRef} | Member: ${reviewDeposit?.member?.fullName}`}
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          {reviewError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{reviewError}</span>
            </div>
          )}

          {reviewAction === "APPROVE" ? (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-1">
              <p className="font-bold">Approving this payment will:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                <li>Change deposit status to Approved</li>
                <li>Increase member's confirmed contribution total by {formatNaira(reviewDeposit?.amount)}</li>
                <li>Update association's group contribution funds</li>
                <li>Record credit entry into the immutable financial ledger</li>
                <li>Send an in-app confirmation notification to {reviewDeposit?.member?.fullName}</li>
              </ul>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-1">
              <p className="font-bold">Rejecting this payment requires a reason:</p>
              <p className="text-[11px]">
                The member will be notified with your rejection notes and will have the opportunity to correct details and resubmit without deleting previous records.
              </p>
            </div>
          )}

          {/* Deposit Summary & Receipt */}
          <div className="grid grid-cols-2 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50">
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
                {reviewDeposit?.paymentDate ? format(new Date(reviewDeposit.paymentDate), "PP") : "N/A"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Method</span>
              <span className="font-medium text-slate-700">{reviewDeposit?.paymentMethod}</span>
            </div>
          </div>

          {reviewDeposit?.receiptUrl && (
            <div className="p-2 border border-slate-200 rounded-xl flex items-center justify-between">
              <span className="font-semibold text-slate-700">Payment Receipt Attached</span>
              <a
                href={reviewDeposit.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-[11px] font-bold"
              >
                Inspect Receipt
              </a>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              {reviewAction === "APPROVE" ? "Optional Approval Note" : "Rejection Reason (Required)"}
            </label>
            <textarea
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder={
                reviewAction === "APPROVE"
                  ? "e.g., Verified in bank statement."
                  : "e.g., Transfer receipt shows different amount or blurry reference."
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
                reviewAction === "APPROVE"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-rose-600 hover:bg-rose-700"
              }`}
            >
              {isSubmittingReview ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>{reviewAction === "APPROVE" ? "Confirm Approval" : "Submit Rejection"}</span>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
