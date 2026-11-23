"use client";

import React, { useState, useEffect } from "react";
import { SuperadminLayout } from "@/components/layouts/SuperadminLayout";
import { ScrollText, Search, ShieldCheck, ShieldAlert, Filter, Clock } from "lucide-react";
import { format } from "date-fns";

export default function SuperadminActivityLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loginActivities, setLoginActivities] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"AUDIT" | "LOGINS">("AUDIT");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchLogs = () => {
    setLoading(true);
    const params = new URLSearchParams({ search });
    fetch(`/api/superadmin/logs?${params.toString()}`)
      .then((r) => r.json())
      .then((res) => {
        setLogs(res.auditLogs || []);
        setLoginActivities(res.loginActivities || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchLogs();
  }, [search]);

  return (
    <SuperadminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Security & Immutable Audit Logs
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Append-only tamper-proof administrative trail and authentication monitoring.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 rounded-xl">
            <button
              onClick={() => setActiveTab("AUDIT")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "AUDIT"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              System Audit Trail ({logs.length})
            </button>
            <button
              onClick={() => setActiveTab("LOGINS")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "LOGINS"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Authentication Logs ({loginActivities.length})
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audit trail by user, action, email, or keyword..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-purple-600 focus:outline-hidden"
            />
          </div>
        </div>

        {activeTab === "AUDIT" ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 font-sans text-slate-500">
                        {format(new Date(log.createdAt), "yyyy-MM-dd HH:mm:ss")}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-sans font-semibold text-slate-900">
                        {log.user?.fullName || "System"}
                      </td>
                      <td className="py-3 px-4 font-sans text-slate-600">
                        {log.user?.role || "SYSTEM"}
                      </td>
                      <td className="py-3 px-4 text-slate-700 max-w-sm truncate" title={log.details}>
                        {log.details}
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {log.ipAddress || "127.0.0.1"}
                      </td>
                    </tr>
                  ))}
                  {logs.length === 0 && !loading && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center font-sans text-slate-400">
                        No audit logs found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Account Holder</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">IP Address</th>
                    <th className="py-3 px-4">Device / User Agent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loginActivities.map((la) => (
                    <tr key={la.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                        {format(new Date(la.createdAt), "yyyy-MM-dd HH:mm:ss")}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {la.email}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {la.user?.fullName || "Unknown / Not found"}
                      </td>
                      <td className="py-3 px-4">
                        {la.status === "SUCCESS" ? (
                          <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px]">
                            Success
                          </span>
                        ) : (
                          <span className="font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full text-[10px]">
                            Failed Attempt
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        {la.ipAddress || "127.0.0.1"}
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-[11px] max-w-xs truncate" title={la.userAgent}>
                        {la.userAgent}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </SuperadminLayout>
  );
}
