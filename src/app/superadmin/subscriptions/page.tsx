"use client";

import React, { useState, useEffect } from "react";
import { SuperadminLayout } from "@/components/layouts/SuperadminLayout";
import { formatNaira } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/Badge";
import {
  CreditCard,
  Check,
  Building2,
  TrendingUp,
  Users,
  Edit2,
  AlertCircle,
  Loader2,
  Calendar,
  Sparkles,
} from "lucide-react";
import { format } from "date-fns";

export default function SuperadminSubscriptionsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [newYearlyPrice, setNewYearlyPrice] = useState("5000");
  const [isSaving, setIsSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchSubscriptionsData = () => {
    setLoading(true);
    fetch("/api/superadmin/subscriptions")
      .then((r) => r.json())
      .then((res) => {
        setData(res);
        if (res.yearlyPrice) {
          setNewYearlyPrice(res.yearlyPrice.toString());
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchSubscriptionsData();
  }, []);

  const handleOpenEdit = () => {
    setNewYearlyPrice(data?.yearlyPrice ? data.yearlyPrice.toString() : "5000");
    setEditError(null);
    setSuccessMsg(null);
    setIsEditModalOpen(true);
  };

  const handleSavePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(newYearlyPrice);
    if (isNaN(price) || price <= 0) {
      setEditError("Please enter a valid amount greater than ₦0.");
      return;
    }

    setIsSaving(true);
    setEditError(null);

    try {
      const res = await fetch("/api/superadmin/subscriptions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ yearlyPrice: price }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to update price");

      setSuccessMsg(resData.message || "Price updated successfully!");
      fetchSubscriptionsData();
      setTimeout(() => {
        setIsEditModalOpen(false);
      }, 1200);
    } catch (err: any) {
      setEditError(err?.message || "Failed to save price");
    } finally {
      setIsSaving(false);
    }
  };

  const currentYearlyPrice = data?.yearlyPrice || 5000;
  const currentMonthlyEquivalent = data?.monthlyEquivalent || (5000 / 12).toFixed(2);
  const previewNumeric = parseFloat(newYearlyPrice) || 0;
  const previewMonthly = (previewNumeric / 12).toFixed(2);

  return (
    <SuperadminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Subscription Plans & Pricing
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Manage free tier limits (up to 10 members) and edit the yearly subscription amount charged to associations.
            </p>
          </div>

          <button
            onClick={handleOpenEdit}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0"
          >
            <Edit2 className="w-4 h-4" />
            <span>Edit Yearly Subscription Price</span>
          </button>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Total Associations
            </span>
            <span className="text-2xl font-black text-slate-900 block mt-1">
              {data?.stats?.totalAssociations || 0}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">Workspaces registered</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">
              Subscribed Associations
            </span>
            <span className="text-2xl font-black text-emerald-600 block mt-1">
              {data?.stats?.subscribedAssociations || 0}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">On active Yearly Plan</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Free Plan Associations
            </span>
            <span className="text-2xl font-black text-slate-900 block mt-1">
              {data?.stats?.freeAssociations || 0}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">Under 10 members</span>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">
              Configured Yearly Price
            </span>
            <span className="text-2xl font-black text-purple-600 block mt-1">
              {formatNaira(currentYearlyPrice)}
            </span>
            <span className="text-[11px] text-slate-500 font-medium">
              ≈ {formatNaira(parseFloat(currentMonthlyEquivalent.toString()))} / mo
            </span>
          </div>
        </div>

        {/* Two Main Plan Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Plan 1: Free Tier */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between space-y-5 relative overflow-hidden">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Community Free Tier
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-extrabold">
                  FREE FOREVER
                </span>
              </div>

              <div>
                <span className="text-3xl font-black text-slate-900">₦0</span>
                <span className="text-xs text-slate-400 font-medium"> / year</span>
              </div>

              <p className="text-xs text-slate-600 font-medium">
                Supports small associations and groups with up to <strong className="text-slate-900">10 members free</strong>.
              </p>

              <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Up to 10 member accounts</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Daily & Monthly contribution categories</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Receipt upload & Administrator verification</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Standard Excel exports & statements</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 text-slate-400 text-[11px]">
              Default plan assigned automatically upon association registration.
            </div>
          </div>

          {/* Plan 2: Yearly Subscription (Editable) */}
          <div className="p-6 rounded-3xl bg-gradient-to-b from-purple-900/5 to-white border-2 border-purple-500/30 shadow-md flex flex-col justify-between space-y-5 relative overflow-hidden">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">
                  Akawo Yearly Subscription
                </span>
                <span className="px-2.5 py-1 rounded-full bg-purple-600 text-white text-[10px] font-extrabold flex items-center gap-1 shadow-xs">
                  <Sparkles className="w-3 h-3" />
                  ACTIVE ANNUAL TIER
                </span>
              </div>

              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-slate-900">
                    {formatNaira(currentYearlyPrice)}
                  </span>
                  <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                    / year
                  </span>
                </div>
                <p className="text-xs text-purple-700 font-semibold mt-1">
                  Equivalent to {formatNaira(parseFloat(currentMonthlyEquivalent.toString()))} / month (billed yearly)
                </p>
              </div>

              <p className="text-xs text-slate-600 font-medium">
                Mandatory for associations exceeding 10 members. Unlocks <strong className="text-slate-900">unlimited members</strong>.
              </p>

              <div className="pt-3 border-t border-purple-100 space-y-2.5 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span className="font-semibold text-slate-900">Unlimited member invitations</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Integrated Paystack automated card & bank transfer payments</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Double-entry ledger & full audit trail</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Meeting fee records & member attendance tracking</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Priority administrator support</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-purple-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Billed once per year via Paystack
              </span>
              <button
                onClick={handleOpenEdit}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit Price</span>
              </button>
            </div>
          </div>
        </div>

        {/* Recent Subscription Payments */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent Subscription Payments</h3>
              <p className="text-xs text-slate-400">Tenant payment transactions processed via Paystack.</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-5">Association</th>
                  <th className="py-3 px-5">Reference</th>
                  <th className="py-3 px-5">Amount</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.recentPayments && data.recentPayments.length > 0 ? (
                  data.recentPayments.map((pay: any) => (
                    <tr key={pay.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-5 font-bold text-slate-900">
                        {pay.association?.name}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-slate-600 text-[11px]">
                        {pay.reference}
                      </td>
                      <td className="py-3.5 px-5 font-extrabold text-slate-900">
                        {formatNaira(pay.amount)}
                      </td>
                      <td className="py-3.5 px-5 text-slate-500">
                        {format(new Date(pay.createdAt), "MMM d, yyyy HH:mm")}
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={pay.status} size="sm" />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                      No subscription payments processed yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit Yearly Subscription Price Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Yearly Subscription Price"
        description="Set the annual subscription fee charged to associations with over 10 members."
        maxWidth="md"
      >
        <form onSubmit={handleSavePrice} className="space-y-4 text-xs">
          {editError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Annual Subscription Price (₦) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                ₦
              </span>
              <input
                type="number"
                min="500"
                step="100"
                value={newYearlyPrice}
                onChange={(e) => setNewYearlyPrice(e.target.value)}
                placeholder="5000"
                className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-black text-base focus:ring-2 focus:ring-purple-600 focus:outline-hidden"
                required
              />
            </div>
          </div>

          {/* Monthly Breakdown Calculation Card */}
          <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200/60 space-y-2">
            <span className="text-[10px] font-bold text-purple-900 uppercase tracking-wider block">
              Calculated Breakdown
            </span>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600">Yearly Billed Amount:</span>
              <span className="font-extrabold text-slate-900">{formatNaira(previewNumeric)}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-600">Equivalent Monthly Worth (÷ 12 months):</span>
              <span className="font-extrabold text-purple-700">{formatNaira(parseFloat(previewMonthly))} / month</span>
            </div>
            <p className="text-[10px] text-slate-400 italic pt-1 border-t border-purple-200/40">
              Associations will only be billed yearly at {formatNaira(previewNumeric)}, with the monthly equivalent shown transparently on checkout.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>Save & Update Pricing</span>
            </button>
          </div>
        </form>
      </Modal>
    </SuperadminLayout>
  );
}
