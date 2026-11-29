"use client";

import React, { useState, useEffect } from "react";
import { MemberLayout } from "@/components/layouts/MemberLayout";
import { ContributionCalendar } from "@/components/member/ContributionCalendar";
import { DepositModal } from "@/components/member/DepositModal";
import { formatNaira } from "@/lib/utils";
import {
  Wallet,
  Users,
  Coins,
  MinusCircle,
  PlusCircle,
  Megaphone,
  ArrowRight,
  TrendingUp,
  Receipt,
  Clock,
  CheckCircle2,
  Landmark,
  Copy,
  Check,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/Badge";

export default function MemberDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyAccount = () => {
    if (data?.association?.accountNumber) {
      navigator.clipboard.writeText(data.association.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const fetchDashboardData = () => {
    setLoading(true);
    fetch("/api/member/dashboard")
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
    fetchDashboardData();
  }, []);

  return (
    <MemberLayout onOpenDepositModal={() => setIsDepositModalOpen(true)}>
      <div className="space-y-6">
        {/* Welcome Banner & Quick Action */}
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-300 text-xs font-semibold mb-3">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span>{data?.association?.name || "Association Member"}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Contribution Overview
              </h2>
              <p className="text-slate-300 text-sm mt-1 max-w-xl">
                Track your personal contributions, group support funds, and financial records transparently.
              </p>
            </div>

            <button
              onClick={() => setIsDepositModalOpen(true)}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-extrabold text-sm rounded-2xl shadow-lg shadow-amber-500/20 transition-all transform active:scale-95 shrink-0"
            >
              <PlusCircle className="w-5 h-5 text-slate-950 stroke-[2.5]" />
              <span>Make Deposit</span>
            </button>
          </div>
        </div>

        {/* Payment Account Card — shown only when admin has set bank details */}
        {data?.association?.accountNumber && (
          <div className="bg-white rounded-2xl p-5 border border-amber-200 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <Landmark className="w-4 h-4 text-amber-600" />
              Where to Pay
            </h3>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {data.association.bankName || ""}
            </p>
            <div className="flex items-center gap-3 mt-1">
              <span className="text-2xl font-black font-mono text-slate-900 tracking-widest">
                {data.association.accountNumber}
              </span>
              <button
                onClick={handleCopyAccount}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 transition-colors text-xs font-bold"
                title="Copy account number"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {data.association.accountName || ""}
            </p>
            {data.association.bankNote && (
              <p className="text-[11px] text-amber-700 mt-2 bg-amber-50 px-3 py-2 rounded-lg border border-amber-100 leading-relaxed">
                {data.association.bankNote}
              </p>
            )}
          </div>
        )}

        {/* Four Financial Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: My Total Contributions (Approved Only) */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                My Contributions
              </span>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-slate-900">
                {formatNaira(data?.overview?.myTotalContributions || 0)}
              </h3>
              <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{data?.overview?.approvedCount || 0} Confirmed Payments</span>
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
              Only admin-approved deposits counted
            </div>
          </div>

          {/* Card 2: Total Group Contributions */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Total Group Funds
              </span>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-slate-900">
                {formatNaira(data?.overview?.totalGroupContributions || 0)}
              </h3>
              <p className="text-[11px] text-blue-600 font-semibold flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Association Total Confirmed</span>
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
              Approved funds across all members
            </div>
          </div>

          {/* Card 3: Pending Contributions */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Pending Approval
              </span>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-slate-900">
                {formatNaira(data?.overview?.myPendingContributions || 0)}
              </h3>
              <p className="text-[11px] text-amber-600 font-semibold flex items-center gap-1">
                <span>{data?.overview?.pendingCount || 0} Awaiting Admin Review</span>
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
              Not added to confirmed total until verified
            </div>
          </div>

          {/* Card 4: My Total Deductions */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                My Total Deductions
              </span>
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <MinusCircle className="w-5 h-5" />
              </div>
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-slate-900">
                {formatNaira(data?.overview?.myTotalDeductions || 0)}
              </h3>
              <p className="text-[11px] text-rose-600 font-semibold">
                Agreed deductions & fines
              </p>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
              Recorded adjustments ledger
            </div>
          </div>
        </div>

        {/* Interactive Contribution Calendar */}
        <section>
          <ContributionCalendar deposits={data?.calendarDeposits || []} />
        </section>

        {/* Lower Row: Recent Announcements & Quick History */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Announcements Card */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs lg:col-span-1">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-900">Announcements</h3>
              </div>
            </div>

            <div className="space-y-3">
              {data?.announcements?.length > 0 ? (
                data.announcements.map((a: any) => (
                  <div
                    key={a.id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">{a.title}</span>
                      {a.priority === "HIGH" && (
                        <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-sm bg-rose-100 text-rose-700">
                          Important
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">{a.content}</p>
                    <span className="text-[10px] text-slate-400 block pt-1">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-6">
                  No announcements published yet.
                </p>
              )}
            </div>
          </div>

          {/* Recent Deposits Preview */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs lg:col-span-2">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-slate-700" />
                <h3 className="text-sm font-bold text-slate-900">Recent Payment Submissions</h3>
              </div>
              <Link
                href="/member/history"
                className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1"
              >
                <span>View Full History</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                    <th className="py-2.5 px-3">Transaction ID</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.calendarDeposits?.slice(0, 5).map((dep: any) => (
                    <tr key={dep.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3 px-3 font-mono font-semibold text-slate-800">
                        {dep.transactionRef}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {new Date(dep.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900">
                        {dep.categoryName}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {formatNaira(dep.amount)}
                      </td>
                      <td className="py-3 px-3">
                        <StatusBadge status={dep.status} size="sm" />
                      </td>
                    </tr>
                  ))}
                  {(!data?.calendarDeposits || data.calendarDeposits.length === 0) && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No deposits recorded yet. Click "Make Deposit" to submit your first contribution!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Make Deposit Modal */}
      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        categories={data?.association?.categories || []}
        onSuccess={fetchDashboardData}
      />
    </MemberLayout>
  );
}
