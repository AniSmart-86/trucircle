"use client";

import React, { useState, useEffect } from "react";
import { SuperadminLayout } from "@/components/layouts/SuperadminLayout";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import {
  Building2,
  PlusCircle,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Lock,
  Unlock,
  CreditCard,
  Users,
  Search,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";

export default function SuperadminAssociationsPage() {
  const [associations, setAssociations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Association Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Suspend Modal
  const [suspendTarget, setSuspendTarget] = useState<any | null>(null);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [isSuspending, setIsSuspending] = useState(false);

  const fetchAssociations = () => {
    setLoading(true);
    fetch("/api/superadmin/associations")
      .then((r) => r.json())
      .then((res) => {
        setAssociations(res.associations || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchAssociations();
  }, []);

  const handleCreateAssociation = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/superadmin/associations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, description }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create association");

      setIsCreateModalOpen(false);
      setName("");
      setCode("");
      setDescription("");
      fetchAssociations();
    } catch (err: any) {
      setError(err?.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmSuspend = async () => {
    if (!suspensionReason.trim()) {
      alert("A reason is required to suspend an association workspace.");
      return;
    }

    setIsSuspending(true);
    try {
      const res = await fetch("/api/superadmin/associations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: suspendTarget.id,
          action: "SUSPEND",
          reason: suspensionReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to suspend association");

      setSuspendTarget(null);
      setSuspensionReason("");
      fetchAssociations();
    } catch (err: any) {
      alert(err?.message);
    } finally {
      setIsSuspending(false);
    }
  };

  const handleReactivate = async (assoc: any) => {
    if (!confirm(`Reactivate workspace for ${assoc.name}?`)) return;

    try {
      const res = await fetch("/api/superadmin/associations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: assoc.id, action: "REACTIVATE" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reactivate");
      fetchAssociations();
    } catch (err: any) {
      alert(err?.message);
    }
  };

  return (
    <SuperadminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Multi-Tenant Associations Management
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Oversee isolated workspace tenants, subscription tiers, and tenant access states.
            </p>
          </div>

          <button
            onClick={() => {
              setIsCreateModalOpen(true);
              setError(null);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Association</span>
          </button>
        </div>

        {/* Associations Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Association Name</th>
                  <th className="py-3 px-4">Workspace Code</th>
                  <th className="py-3 px-4">Administrator</th>
                  <th className="py-3 px-4">Members</th>
                  <th className="py-3 px-4">Subscription Plan</th>
                  <th className="py-3 px-4">Registered Date</th>
                  <th className="py-3 px-4">Workspace Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {associations.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {a.name}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-purple-700">
                      {a.code}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      {a.administrators?.[0]?.fullName || "None Appointed"}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {a.totalMembers} members
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                        {a.currentPlan}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {format(new Date(a.createdAt), "MMM d, yyyy")}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={a.status} size="sm" />
                      {a.status === "SUSPENDED" && (
                        <span className="text-[9px] text-rose-600 block mt-0.5 truncate max-w-[120px]" title={a.suspensionReason}>
                          {a.suspensionReason}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {a.status === "ACTIVE" ? (
                        <button
                          onClick={() => {
                            setSuspendTarget(a);
                            setSuspensionReason("");
                          }}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px] rounded-lg border border-rose-200"
                        >
                          Suspend Workspace
                        </button>
                      ) : (
                        <button
                          onClick={() => handleReactivate(a)}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-[11px] rounded-lg border border-emerald-200"
                        >
                          Reactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Association Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Association Workspace"
        description="Creates a new isolated multi-tenant organization with its own members, financial records, and categories."
        maxWidth="md"
      >
        <form onSubmit={handleCreateAssociation} className="space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Association Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!code) {
                  setCode(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-"));
                }
              }}
              placeholder="e.g. Friends and Family Association"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-semibold"
              required
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Unique Workspace Code / Slug <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              placeholder="e.g. friends-family"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-purple-700 font-bold"
              required
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Description (Optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief overview of the association or community..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl flex items-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Create Workspace</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Suspend Workspace Modal */}
      <Modal
        isOpen={!!suspendTarget}
        onClose={() => setSuspendTarget(null)}
        title="Suspend Association Workspace"
        description={`Workspace: ${suspendTarget?.name} (${suspendTarget?.code})`}
        maxWidth="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-1">
            <h4 className="font-bold">Workspace Suspension Effect:</h4>
            <p className="text-[11px]">
              Suspending an association restricts access to its dashboard and revokes active sessions for its members and administrators.
              <strong> All financial records, member contributions, and settings are strictly preserved.</strong>
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Reason for Workspace Suspension <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={suspensionReason}
              onChange={(e) => setSuspensionReason(e.target.value)}
              placeholder="e.g. Expired SaaS subscription, terms violation, or administrator requested pause..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSuspendTarget(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSuspending}
              onClick={handleConfirmSuspend}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-2"
            >
              {isSuspending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Confirm Suspension</span>
            </button>
          </div>
        </div>
      </Modal>
    </SuperadminLayout>
  );
}
