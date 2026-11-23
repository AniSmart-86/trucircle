"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { formatNaira } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  FileSpreadsheet,
  TrendingUp,
  PieChart as PieIcon,
  Users,
  AlertTriangle,
  Clock,
  Download,
  Calendar,
  Wallet,
} from "lucide-react";
import * as XLSX from "xlsx";
import { format } from "date-fns";

const COLORS = ["#0B1F3A", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899"];

export default function AdminFinancialReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number | null>(new Date().getMonth() + 1);

  const fetchReports = () => {
    setLoading(true);
    const params = new URLSearchParams({
      year: year.toString(),
      ...(selectedMonth !== null && { month: selectedMonth.toString() }),
    });

    fetch(`/api/admin/financial-reports?${params.toString()}`)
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
    fetchReports();
  }, [year, selectedMonth]);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const handleExportMonthlyContributors = () => {
    if (!data?.monthlyContributors || data.monthlyContributors.length === 0) return;

    const rows = data.monthlyContributors.map((m: any) => ({
      "Member Name": m.memberName,
      "Email Address": m.email,
      "Total Contributed (NGN)": m.totalContributed,
      "Number of Deposits": m.depositsCount,
      "Categories Paid": m.categories.join(", "),
      "Last Payment Date": format(new Date(m.lastPaymentDate), "yyyy-MM-dd"),
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Monthly Contributors");
    XLSX.writeFile(
      wb,
      `Monthly_Contributors_${monthNames[(selectedMonth || 1) - 1]}_${year}.xlsx`
    );
  };

  const handleExportStatement = () => {
    if (!data?.financialStatement) return;
    const stmt = data.financialStatement;
    const rows = [
      { Metric: "Financial Statement Period", Value: `Year ${stmt.year}` },
      { Metric: "Opening Balance", Value: stmt.openingBalance },
      { Metric: "Total Approved Contributions (+)", Value: stmt.approvedContributions },
      { Metric: "Total Meeting & Event Fees (+)", Value: stmt.meetingFees },
      { Metric: "Total Deductions & Expenses (-)", Value: stmt.deductionsAndExpenses },
      { Metric: "Closing Balance (Net Available Funds)", Value: stmt.closingBalance },
      { Metric: "Platform Transaction Fees (Separated)", Value: stmt.platformFees },
    ];

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Financial Statement");
    XLSX.writeFile(wb, `Financial_Statement_${year}.xlsx`);
  };

  const stmt = data?.financialStatement;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Financial Statements & Analytics
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Double-entry ledger summaries, monthly contributor audit lists, and non-contributor tracking.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value, 10))}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 shadow-xs"
            >
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>

            <button
              onClick={handleExportStatement}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>Export Financial Statement</span>
            </button>
          </div>
        </div>

        {/* Financial Statement Ledger Card */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-extrabold text-white">
                Official Financial Statement ({year})
              </h3>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">
              Only verified & approved entries count
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
                Opening Balance
              </span>
              <span className="text-lg font-bold text-slate-300">
                {formatNaira(stmt?.openingBalance || 0)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
              <span className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider block">
                Approved Contributions (+)
              </span>
              <span className="text-lg font-extrabold text-emerald-400">
                +{formatNaira(stmt?.approvedContributions || 0)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60">
              <span className="text-[10px] text-rose-400 uppercase font-bold tracking-wider block">
                Deductions & Expenses (-)
              </span>
              <span className="text-lg font-extrabold text-rose-400">
                -{formatNaira(stmt?.deductionsAndExpenses || 0)}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <span className="text-[10px] text-amber-400 uppercase font-bold tracking-wider block">
                Closing Balance (Available Funds)
              </span>
              <span className="text-xl font-black text-amber-400">
                {formatNaira(stmt?.closingBalance || 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Charts: Monthly Inflows vs Outflows */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-slate-800" />
              <span>Monthly Contributions vs. Deductions ({year})</span>
            </h3>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.monthlySummary || []}>
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickFormatter={(v) => `₦${v >= 1000 ? `${v / 1000}k` : v}`}
                  />
                  <Tooltip formatter={(v: any) => formatNaira(v)} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="contributions" fill="#10B981" name="Contributions (+)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="deductions" fill="#EF4444" name="Deductions (-)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Share */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-slate-800" />
              <span>Contribution by Category</span>
            </h3>

            <div className="h-64 w-full flex items-center justify-center">
              {data?.categoryTotals?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryTotals}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="amount"
                    >
                      {data.categoryTotals.map((_: any, idx: number) => (
                        <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any) => formatNaira(v)} />
                    <Legend wrapperStyle={{ fontSize: "10px" }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-xs text-slate-400">No approved deposits for {year}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section: Monthly Contributor Audit Report */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-amber-500" />
                <span>Monthly Contributor Audit Report</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Detailed list of all members who made approved contributions in the selected month.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={selectedMonth || ""}
                onChange={(e) => setSelectedMonth(e.target.value ? parseInt(e.target.value, 10) : null)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 shadow-xs"
              >
                {monthNames.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name} {year}
                  </option>
                ))}
              </select>

              <button
                onClick={handleExportMonthlyContributors}
                disabled={!data?.monthlyContributors || data.monthlyContributors.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export List</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2.5 px-3">Member Name</th>
                  <th className="py-2.5 px-3">Email Address</th>
                  <th className="py-2.5 px-3">Total Contributed</th>
                  <th className="py-2.5 px-3">Number of Deposits</th>
                  <th className="py-2.5 px-3">Categories Paid</th>
                  <th className="py-2.5 px-3">Last Payment Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.monthlyContributors?.map((m: any) => (
                  <tr key={m.memberId} className="hover:bg-slate-50/60">
                    <td className="py-3 px-3 font-bold text-slate-900">{m.memberName}</td>
                    <td className="py-3 px-3 text-slate-600">{m.email}</td>
                    <td className="py-3 px-3 font-extrabold text-emerald-700">{formatNaira(m.totalContributed)}</td>
                    <td className="py-3 px-3 font-semibold text-slate-800">{m.depositsCount}</td>
                    <td className="py-3 px-3 text-slate-700">{m.categories.join(", ")}</td>
                    <td className="py-3 px-3 text-slate-500">{format(new Date(m.lastPaymentDate), "MMM d, yyyy")}</td>
                  </tr>
                ))}
                {(!data?.monthlyContributors || data.monthlyContributors.length === 0) && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No approved contributions recorded for {monthNames[(selectedMonth || 1) - 1]}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Non-Contributing Members Watchlist */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h4 className="text-sm font-bold text-slate-900">
              Members With Zero Contributions in {year} ({data?.nonContributingMembers?.length || 0})
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
            {data?.nonContributingMembers?.map((m: any) => (
              <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-bold text-slate-900 block">{m.fullName}</span>
                <span className="text-slate-500 text-[11px] block">{m.email}</span>
                <span className="text-[10px] text-slate-400 block mt-1">
                  Joined: {format(new Date(m.createdAt), "MMM d, yyyy")}
                </span>
              </div>
            ))}
            {(!data?.nonContributingMembers || data.nonContributingMembers.length === 0) && (
              <p className="text-xs text-emerald-600 font-semibold col-span-full">
                All active members have made contributions this year! 🎉
              </p>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
