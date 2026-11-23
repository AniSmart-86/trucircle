"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Settings, Building2, Coins, Bell, CheckCircle2, AlertCircle } from "lucide-react";

export default function AdminSettingsPage() {
  const [association, setAssociation] = useState<any>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/member/dashboard")
      .then((r) => r.json())
      .then((data) => {
        if (data.association) setAssociation(data.association);
      });
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <AdminLayout>
      <div className="max-w-3xl space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Association Configuration & Rules
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage association profile, platform fee calculation parameters, and automated reminder preferences.
          </p>
        </div>

        {saved && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Association settings updated successfully.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5 text-xs">
          {/* Association Profile */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
              <Building2 className="w-4 h-4 text-slate-700" />
              <span>Workspace Profile</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Association Name</label>
                <input
                  type="text"
                  defaultValue={association?.name || "Unity Classmates Association"}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Association Short Code / Slug</label>
                <input
                  type="text"
                  disabled
                  value={association?.code || "unity"}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Platform Fee Rules */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
              <Coins className="w-4 h-4 text-amber-500" />
              <span>Default Platform Fee Parameters</span>
            </h3>
            <p className="text-slate-500">
              Configured platform fee is automatically appended to deposit submissions. Members view the transparent breakdown before paying.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Percentage Fee (%)</label>
                <input
                  type="number"
                  step="0.1"
                  defaultValue={association?.platformFeePercent || 1.5}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Fixed Fee (₦)</label>
                <input
                  type="number"
                  step="1"
                  defaultValue={association?.platformFeeFixed || 50}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold"
                />
              </div>
            </div>
          </div>

          {/* Automated Reminders */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-2 border-b border-slate-100">
              <Bell className="w-4 h-4 text-slate-700" />
              <span>Contribution Reminders</span>
            </h3>

            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-4 h-4 rounded text-slate-900 focus:ring-slate-900"
                />
                <div>
                  <span className="font-bold text-slate-800 block">Send reminder 3 days before deadline</span>
                  <span className="text-[11px] text-slate-500">Sends in-app notifications and email alerts to all members</span>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-4 h-4 rounded text-slate-900 focus:ring-slate-900"
                />
                <div>
                  <span className="font-bold text-slate-800 block">Notify on monthly contribution due date</span>
                  <span className="text-[11px] text-slate-500">Prompts members on the 1st of each month</span>
                </div>
              </label>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-xs transition-colors"
            >
              Save Configuration
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
