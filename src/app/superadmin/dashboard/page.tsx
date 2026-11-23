"use client";

import React, { useState, useEffect } from "react";
import { SuperadminLayout } from "@/components/layouts/SuperadminLayout";
import { formatNaira } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import {
  TrendingUp,
  Building2,
  Users2,
  ShieldCheck,
  ShieldAlert,
  Coins,
  CreditCard,
  ArrowRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Link from "next/link";
import { format } from "date-fns";

export default function SuperadminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/superadmin/dashboard")
      .then((r) => r.json())
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const overview = data?.overview;

  return (
    <SuperadminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Platform Master Overview
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Global metrics, registered multi-tenant associations, system users, and cumulative platform fee revenue.
          </p>
        </div>

        {/* Global Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Total Associations
              </span>
              <Building2 className="w-4 h-4 text-purple-600" />
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900">
              {overview?.totalAssociations || 0}
            </h3>
            <Link href="/superadmin/associations" className="text-[10px] text-purple-600 font-bold hover:underline block">
              Manage workspaces →
            </Link>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Association Admins
              </span>
              <Users2 className="w-4 h-4 text-blue-600" />
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900">
              {overview?.totalAdmins || 0}
            </h3>
            <span className="text-[10px] text-slate-500 block">Appointed administrators</span>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Total Members
              </span>
              <Users2 className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900">
              {overview?.totalMembers || 0}
            </h3>
            <span className="text-[10px] text-emerald-600 font-semibold block">
              {overview?.totalActiveUsers || 0} active platform users
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Platform Revenue
              </span>
              <Coins className="w-4 h-4 text-amber-500" />
            </div>
            <h3 className="text-2xl font-extrabold text-amber-600">
              {formatNaira(overview?.totalPlatformFeesGenerated || 0)}
            </h3>
            <span className="text-[10px] text-slate-400 block">
              {overview?.totalPlatformTransactions || 0} processed fees
            </span>
          </div>
        </div>

        {/* Growth Chart */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-bold text-slate-900">
                Monthly Association Workspace Registrations
              </h3>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthlyGrowth || []}>
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#7C3AED" radius={[6, 6, 0, 0]} name="New Associations" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Associations Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">
              Registered Associations Directory
            </h3>
            <Link
              href="/superadmin/associations"
              className="text-xs font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-2.5 px-3">Association Name</th>
                  <th className="py-2.5 px-3">Unique Code</th>
                  <th className="py-2.5 px-3">Administrator</th>
                  <th className="py-2.5 px-3">Members</th>
                  <th className="py-2.5 px-3">Registered Date</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.recentAssociations?.map((a: any) => (
                  <tr key={a.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-3 font-bold text-slate-900">{a.name}</td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-600">{a.code}</td>
                    <td className="py-3 px-3 text-slate-700">
                      {a.users?.[0]?.fullName || "No Admin"}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {a._count?.users || 0} members
                    </td>
                    <td className="py-3 px-3 text-slate-500">
                      {format(new Date(a.createdAt), "MMM d, yyyy")}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={a.status} size="sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </SuperadminLayout>
  );
}
