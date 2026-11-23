"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { StatusBadge } from "@/components/ui/Badge";
import { UserPlus, Copy, Check, Trash2, Clock, Mail } from "lucide-react";
import { format } from "date-fns";

export default function AdminInvitationsPage() {
  const [invitations, setInvitations] = useState<any[]>([]);
  const [subscriptionInfo, setSubscriptionInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchInvitations = () => {
    setLoading(true);
    fetch("/api/admin/invitations")
      .then((r) => r.json())
      .then((res) => {
        setInvitations(res.invitations || []);
        setSubscriptionInfo(res.subscriptionInfo || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  const handleCopyLink = (token: string, id: string) => {
    const baseUrl = window.location.origin;
    navigator.clipboard.writeText(`${baseUrl}/accept-invitation/${token}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Are you sure you want to revoke this invitation?")) return;
    try {
      await fetch("/api/admin/invitations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "REVOKE" }),
      });
      fetchInvitations();
    } catch (err: any) {
      alert(err?.message);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Member Invitations
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Track active 72-hour invitation links, resend, or revoke unaccepted tokens.
            </p>
          </div>

          {subscriptionInfo && (
            <div className="flex items-center gap-3 bg-white border border-slate-200 px-4 py-2.5 rounded-2xl shadow-xs">
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {subscriptionInfo.isSubscribed ? "Yearly Subscription" : "Free Plan Tier"}
                </span>
                <span className="text-xs font-black text-slate-900">
                  {subscriptionInfo.isSubscribed
                    ? `${subscriptionInfo.memberCount} Members (Unlimited)`
                    : `${subscriptionInfo.totalUsed} / ${subscriptionInfo.freeLimit} Free Members`}
                </span>
              </div>
              {!subscriptionInfo.isSubscribed && (
                <a
                  href="/admin/subscription"
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0"
                >
                  Upgrade (₦5,000/yr)
                </a>
              )}
            </div>
          )}
        </div>

        {subscriptionInfo && !subscriptionInfo.isSubscribed && subscriptionInfo.totalUsed >= subscriptionInfo.freeLimit && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="space-y-0.5">
              <p className="font-bold">Free Plan Limit Reached (10 Members)</p>
              <p className="text-amber-700 text-[11px]">
                You have reached the maximum 10 members allowed on the free plan. To invite more members, upgrade to the Yearly Subscription.
              </p>
            </div>
            <a
              href="/admin/subscription"
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0 text-center"
            >
              Upgrade Plan
            </a>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 border-b border-slate-200/80 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Invited Email</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Sent Date</th>
                  <th className="py-3 px-4">Expires</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invitations.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {inv.email}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-medium">
                      {inv.fullName || "—"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {inv.role}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={inv.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {format(new Date(inv.createdAt), "MMM d, yyyy")}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {format(new Date(inv.expiresAt), "MMM d, h:mm a")}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {inv.status === "PENDING" && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleCopyLink(inv.token, inv.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px]"
                          >
                            {copiedId === inv.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === inv.id ? "Copied" : "Copy Link"}</span>
                          </button>
                          <button
                            onClick={() => handleRevoke(inv.id)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg"
                            title="Revoke Invitation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {invitations.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No invitations issued yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
