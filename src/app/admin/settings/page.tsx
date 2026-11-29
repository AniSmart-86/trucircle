"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Settings, Building2, Landmark, Bell, CheckCircle2, AlertCircle, Loader2, Copy } from "lucide-react";

export default function AdminSettingsPage() {
  const [association, setAssociation] = useState<any>(null);

  // Bank account state
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [bankNote, setBankNote] = useState("");
  const [bankSaving, setBankSaving] = useState(false);
  const [bankSuccess, setBankSuccess] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);

  useEffect(() => {
    // Load association info
    fetch("/api/member/dashboard")
      .then((r) => r.json())
      .then((data) => {
        if (data.association) setAssociation(data.association);
      });

    // Load current bank account
    fetch("/api/admin/bank-account")
      .then((r) => r.json())
      .then((data) => {
        if (data.bankAccount) {
          setBankName(data.bankAccount.bankName || "");
          setAccountName(data.bankAccount.accountName || "");
          setAccountNumber(data.bankAccount.accountNumber || "");
          setBankNote(data.bankAccount.bankNote || "");
        }
      });
  }, []);

  const handleBankSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankSaving(true);
    setBankError(null);
    setBankSuccess(false);
    try {
      const res = await fetch("/api/admin/bank-account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bankName, accountName, accountNumber, bankNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      setBankSuccess(true);
      setTimeout(() => setBankSuccess(false), 4000);
    } catch (err: any) {
      setBankError(err?.message || "An error occurred");
    } finally {
      setBankSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Workspace Settings
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Configure your association profile and payment account details shown to members.
          </p>
        </div>

        {/* Association Profile (read-only info) */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-slate-700" />
            <span>Workspace Profile</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Association Name</label>
              <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 font-medium">
                {association?.name || "—"}
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Workspace Code</label>
              <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 font-mono">
                {association?.code || "—"}
              </div>
            </div>
          </div>
        </div>

        {/* Payment Account Details */}
        <form onSubmit={handleBankSave} className="space-y-5 text-xs">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
              <Landmark className="w-4 h-4 text-amber-600" />
              <span>Payment Account Details</span>
            </h3>
            <p className="text-slate-500 text-[11px]">
              These details are shown to members on their dashboard so they know where to send their contributions. Keep them accurate.
            </p>

            {bankSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Bank account details updated. Members can now see them on their dashboard.</span>
              </div>
            )}
            {bankError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bankError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Bank Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. First Bank of Nigeria"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-medium focus:ring-2 focus:ring-slate-900 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Account Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 0123456789"
                  maxLength={12}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-mono font-bold focus:ring-2 focus:ring-slate-900 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Account Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="e.g. Unity Classmates Association"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-medium focus:ring-2 focus:ring-slate-900 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Payment Note (Optional)</label>
              <textarea
                rows={2}
                value={bankNote}
                onChange={(e) => setBankNote(e.target.value)}
                placeholder="e.g. Use your full name as payment description when making a transfer."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={bankSaving}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {bankSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  "Save Account Details"
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Reminders (informational only) */}
        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 text-xs">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
            <Bell className="w-4 h-4 text-slate-700" />
            <span>Contribution Reminders</span>
          </h3>
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-slate-900 focus:ring-slate-900" />
              <div>
                <span className="font-bold text-slate-800 block">Send reminder 3 days before deadline</span>
                <span className="text-[11px] text-slate-500">In-app notifications sent to all members</span>
              </div>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-slate-900 focus:ring-slate-900" />
              <div>
                <span className="font-bold text-slate-800 block">Notify on monthly contribution due date</span>
                <span className="text-[11px] text-slate-500">Prompts members on the 1st of each month</span>
              </div>
            </label>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
