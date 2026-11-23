"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { formatNaira } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import {
  Users,
  Search,
  UserPlus,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  MinusCircle,
  Eye,
  Loader2,
  Mail,
  Copy,
  Check,
} from "lucide-react";
import { format } from "date-fns";

export default function AdminMembersPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Invite Modal
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [inviteResult, setInviteResult] = useState<any | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [requiresUpgrade, setRequiresUpgrade] = useState(false);
  const [copied, setCopied] = useState(false);

  // Suspend Modal
  const [suspendMember, setSuspendMember] = useState<any | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [isSuspending, setIsSuspending] = useState(false);

  const fetchMembers = () => {
    setLoading(true);
    const params = new URLSearchParams({
      search,
      status: statusFilter,
    });

    fetch(`/api/admin/members?${params.toString()}`)
      .then((r) => r.json())
      .then((res) => {
        setMembers(res.members || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchMembers();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchMembers();
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsInviting(true);
    setInviteError(null);
    setRequiresUpgrade(false);
    try {
      const res = await fetch("/api/admin/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, fullName: inviteName }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requiresUpgrade) {
          setRequiresUpgrade(true);
        }
        throw new Error(data.error || "Failed to send invitation");
      }

      setInviteResult(data);
      fetchMembers();
    } catch (err: any) {
      setInviteError(err?.message || "Error sending invitation");
    } finally {
      setIsInviting(false);
    }
  };

  const handleConfirmSuspend = async () => {
    if (!suspensionReason.trim()) {
      alert("A suspension reason is required.");
      return;
    }

    setIsSuspending(true);
    try {
      const res = await fetch(`/api/admin/members/${suspendMember.id}/suspend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SUSPEND",
          reason: suspensionReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to suspend member");

      setSuspendMember(null);
      setSuspensionReason("");
      fetchMembers();
    } catch (err: any) {
      alert(err?.message);
    } finally {
      setIsSuspending(false);
    }
  };

  const handleReactivateMember = async (member: any) => {
    if (!confirm(`Are you sure you want to reactivate ${member.fullName}'s account?`)) return;

    try {
      const res = await fetch(`/api/admin/members/${member.id}/suspend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REACTIVATE" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reactivate");
      fetchMembers();
    } catch (err: any) {
      alert(err?.message);
    }
  };

  const copyInviteLink = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Member Directory & Management
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Invite members, manage statuses, suspend accounts, and view contribution standings.
            </p>
          </div>

          <button
            onClick={() => {
              setIsInviteModalOpen(true);
              setInviteResult(null);
              setInviteEmail("");
              setInviteName("");
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
          >
            <UserPlus className="w-4 h-4 text-amber-400" />
            <span>Invite New Member</span>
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
              placeholder="Search members by name, email, or phone..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-hidden"
            />
          </form>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full sm:w-48 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:ring-2 focus:ring-slate-900"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        {/* Members Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 border-b border-slate-200/80 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Member Name</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Date Joined</th>
                  <th className="py-3 px-4">Total Contributions</th>
                  <th className="py-3 px-4">Approved Deposits</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4">Last Login</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-400 font-bold text-xs flex items-center justify-center uppercase overflow-hidden">
                          {m.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.avatarUrl} alt={m.fullName} className="w-full h-full object-cover" />
                          ) : (
                            m.fullName.substring(0, 2)
                          )}
                        </div>
                        <span className="font-bold text-slate-900">{m.fullName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-800 font-medium block">{m.email}</span>
                      <span className="text-[10px] text-slate-400">{m.phone || "No phone"}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {format(new Date(m.createdAt), "MMM d, yyyy")}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-700">
                      {formatNaira(m.totalContributions)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 font-semibold">
                      {m.approvedDepositsCount} deposits
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={m.status} size="sm" />
                      {m.status === "SUSPENDED" && m.suspensionReason && (
                        <span className="text-[9px] text-rose-600 block mt-0.5 truncate max-w-[120px]" title={m.suspensionReason}>
                          Reason: {m.suspensionReason}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {m.lastLoginAt ? format(new Date(m.lastLoginAt), "MMM d, HH:mm") : "Never"}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {m.status === "ACTIVE" ? (
                          <button
                            onClick={() => {
                              setSuspendMember(m);
                              setSuspensionReason("");
                            }}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px] rounded-lg border border-rose-200 transition-colors"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            onClick={() => handleReactivateMember(m)}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-[11px] rounded-lg border border-emerald-200 transition-colors"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {members.length === 0 && !loading && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No members found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Invite Member Modal */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite New Association Member"
        description="Generates a unique 72-hour invitation link and sends an invitation email via Resend."
        maxWidth="md"
      >
        {!inviteResult ? (
          <form onSubmit={handleSendInvite} className="space-y-4 text-xs">
            {inviteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-2">
                <p className="font-semibold">{inviteError}</p>
                {requiresUpgrade && (
                  <a
                    href="/admin/subscription"
                    className="inline-block px-3 py-1.5 bg-slate-900 text-white rounded-lg font-bold text-[11px] hover:bg-slate-800"
                  >
                    Go to Subscription Page (₦5,000/yr)
                  </a>
                )}
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Member Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="member@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-slate-900"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Member Full Name (Optional)
              </label>
              <input
                type="text"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="e.g. John Okon"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 space-y-1">
              <p className="font-semibold text-slate-700">Invitation Rules:</p>
              <p>• Unique, single-use token valid for 72 hours.</p>
              <p>• Member cannot register without a valid administrator invitation.</p>
              <p>• Automatically assigns the member to this association upon acceptance.</p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsInviteModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isInviting}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl flex items-center gap-2"
              >
                {isInviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4 text-amber-400" />}
                <span>Send Invitation</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h4 className="font-bold">Invitation Generated & Sent!</h4>
              </div>
              <p className="text-[11px]">{inviteResult.message}</p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Direct Registration Link</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={inviteResult.inviteUrl}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => copyInviteLink(inviteResult.inviteUrl)}
                  className="px-3 py-2 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 flex items-center gap-1 shrink-0"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="px-5 py-2 bg-slate-900 text-white font-bold rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Suspend Member Modal */}
      <Modal
        isOpen={!!suspendMember}
        onClose={() => setSuspendMember(null)}
        title="Suspend Member Account"
        description={`Member: ${suspendMember?.fullName} (${suspendMember?.email})`}
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-1">
            <h4 className="font-bold">Security & Financial Preservation Notice</h4>
            <p className="text-[11px]">
              Suspending this member will immediately revoke their active sessions and prevent them from logging in.
              <strong> All previous deposit records and financial history will remain strictly preserved.</strong>
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Reason for Suspension <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={suspensionReason}
              onChange={(e) => setSuspensionReason(e.target.value)}
              placeholder="e.g. Non-payment of agreed dues, disciplinary review, or member request..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSuspendMember(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSuspending}
              onClick={handleConfirmSuspend}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-2"
            >
              {isSuspending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Confirm Suspension</span>
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
