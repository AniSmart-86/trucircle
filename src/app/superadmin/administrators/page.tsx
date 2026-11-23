"use client";

import React, { useState, useEffect } from "react";
import { SuperadminLayout } from "@/components/layouts/SuperadminLayout";
import { StatusBadge } from "@/components/ui/Badge";
import { Users2, ShieldAlert, KeyRound, Building2 } from "lucide-react";
import { format } from "date-fns";

export default function SuperadminAdministratorsPage() {
  const [administrators, setAdministrators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAdmins = () => {
    setLoading(true);
    fetch("/api/superadmin/administrators")
      .then((r) => r.json())
      .then((res) => {
        setAdministrators(res.administrators || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleAction = async (id: string, action: string) => {
    try {
      const res = await fetch("/api/superadmin/administrators", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      alert(data.message);
      fetchAdmins();
    } catch (err: any) {
      alert(err?.message);
    }
  };

  return (
    <SuperadminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Association Administrators Directory
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Global administrators managing individual tenant workspaces across the platform.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Administrator Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Association Managed</th>
                  <th className="py-3 px-4">Appointed Date</th>
                  <th className="py-3 px-4">Last Login</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {administrators.map((admin) => (
                  <tr key={admin.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {admin.fullName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {admin.email}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-purple-700">
                        {admin.association?.name || "Global / Unassigned"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {format(new Date(admin.createdAt), "MMM d, yyyy")}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {admin.lastLoginAt ? format(new Date(admin.lastLoginAt), "MMM d, HH:mm") : "Never"}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={admin.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleAction(admin.id, "REVOKE_SESSIONS")}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] rounded-lg transition-colors"
                          title="Revoke all active sessions on other devices"
                        >
                          Revoke Sessions
                        </button>
                        {admin.status === "ACTIVE" ? (
                          <button
                            onClick={() => handleAction(admin.id, "SUSPEND")}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-[11px] rounded-lg"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            onClick={() => handleAction(admin.id, "REACTIVATE")}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold text-[11px] rounded-lg"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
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
