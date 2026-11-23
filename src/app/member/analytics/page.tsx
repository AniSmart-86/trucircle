"use client";

import React, { useState, useEffect } from "react";
import { MemberLayout } from "@/components/layouts/MemberLayout";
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
  TrendingUp,
  PieChart as PieIcon,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  Calendar,
  Filter,
} from "lucide-react";
import { format } from "date-fns";

const COLORS = ["#0B1F3A", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899"];

export default function MemberAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number | null>(new Date().getMonth() + 1);
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const fetchAnalytics = () => {
    setLoading(true);
    const params = new URLSearchParams({
      year: year.toString(),
      ...(selectedMonth !== null && { month: selectedMonth.toString() }),
      categoryId: categoryFilter,
    });

    fetch(`/api/member/analytics?${params.toString()}`)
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
    fetchAnalytics();
  }, [year, selectedMonth, categoryFilter]);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  return (
    <MemberLayout>
      <div className="space-y-6">
        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Contribution Analytics
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Visual insights into your personal contribution records and group member activity.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value, 10))}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-slate-900 focus:outline-hidden"
            >
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-slate-900 focus:outline-hidden"
            >
              <option value="ALL">All Categories</option>
              {data?.categories?.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3 Metric Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase">Approved Deposits</span>
              <h3 className="text-2xl font-black text-slate-900">
                {data?.personalStats?.approvedCount || 0}
              </h3>
              <span className="text-xs font-bold text-emerald-700">
                {formatNaira(data?.personalStats?.totalContributed || 0)}
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase">Pending Review</span>
              <h3 className="text-2xl font-black text-slate-900">
                {data?.personalStats?.pendingCount || 0}
              </h3>
              <span className="text-xs text-amber-600 font-semibold">Awaiting Admin</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase">Rejected Deposits</span>
              <h3 className="text-2xl font-black text-slate-900">
                {data?.personalStats?.rejectedCount || 0}
              </h3>
              <span className="text-xs text-rose-600 font-semibold">Action Required</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <XCircle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Charts: Personal Monthly Trend & Category Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Trend (Bar Chart) */}
          <div className="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-slate-800" />
                <h3 className="text-sm font-bold text-slate-900">
                  My Monthly Contribution Trend ({year})
                </h3>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.personalStats?.personalMonthlyTrend || []}>
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickFormatter={(val) => `₦${val >= 1000 ? `${val / 1000}k` : val}`}
                  />
                  <Tooltip
                    formatter={(value: any) => [formatNaira(value), "Contributed"]}
                    labelStyle={{ fontWeight: "bold" }}
                  />
                  <Bar dataKey="amount" fill="#0B1F3A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Breakdown (Pie Chart) */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-slate-800" />
              <h3 className="text-sm font-bold text-slate-900">Category Breakdown</h3>
            </div>

            <div className="h-64 w-full flex items-center justify-center">
              {data?.personalStats?.categoryBreakdown?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.personalStats.categoryBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="amount"
                    >
                      {data.personalStats.categoryBreakdown.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: any) => formatNaira(value)} />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-xs text-slate-400">No approved contributions yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Section: Monthly Group Contribution Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-500" />
                <h3 className="text-base font-bold text-slate-900">
                  Monthly Group Contribution Activity
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Number of association members who made approved contributions each month.
              </p>
            </div>

            {/* Select Month Pill Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Selected Month:</span>
              <select
                value={selectedMonth || ""}
                onChange={(e) => setSelectedMonth(e.target.value ? parseInt(e.target.value, 10) : null)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900"
              >
                {monthNames.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Group Contributors Chart */}
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.groupStats?.groupMonthlyActivity || []}>
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  formatter={(val: any, name: string) => [
                    name === "contributorsCount" ? `${val} Members` : formatNaira(val),
                    name === "contributorsCount" ? "Contributors" : "Total Funds",
                  ]}
                />
                <Bar
                  dataKey="contributorsCount"
                  fill="#F59E0B"
                  radius={[6, 6, 0, 0]}
                  name="contributorsCount"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* List of members who contributed in selected month */}
          {selectedMonth && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Approved Contributors in {monthNames[selectedMonth - 1]} ({data?.groupStats?.monthlyContributorsList?.length || 0})
                </h4>
                <span className="text-xs text-slate-500">
                  Transparency without exposing personal receipts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data?.groupStats?.monthlyContributorsList?.map((m: any) => (
                  <div
                    key={m.memberId}
                    className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-900 text-amber-400 font-bold text-xs flex items-center justify-center uppercase overflow-hidden">
                        {m.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.avatarUrl} alt={m.fullName} className="w-full h-full object-cover" />
                        ) : (
                          m.fullName.substring(0, 2)
                        )}
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-900 block truncate max-w-[120px]">
                          {m.fullName}
                        </span>
                        <span className="text-[10px] text-slate-500 block">
                          {m.depositsCount} payment{m.depositsCount > 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-black text-emerald-700 block">
                        {formatNaira(m.totalAmount)}
                      </span>
                      <span className="text-[9px] text-slate-400 block">
                        Last: {format(new Date(m.lastContributionDate), "MMM d")}
                      </span>
                    </div>
                  </div>
                ))}
                {(!data?.groupStats?.monthlyContributorsList || data.groupStats.monthlyContributorsList.length === 0) && (
                  <div className="col-span-full py-8 text-center text-xs text-slate-400">
                    No approved contributions recorded for {monthNames[selectedMonth - 1]}.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </MemberLayout>
  );
}
