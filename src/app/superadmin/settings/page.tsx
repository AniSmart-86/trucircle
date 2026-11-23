"use client";

import React, { useState } from "react";
import { SuperadminLayout } from "@/components/layouts/SuperadminLayout";
import { Settings, ShieldCheck, CheckCircle2 } from "lucide-react";

export default function SuperadminSettingsPage() {
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <SuperadminLayout>
      <div className="max-w-2xl space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Platform Master Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Global controls, default tenant quotas, session expiration policies, and security parameters.
          </p>
        </div>

        {saved && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Platform settings updated successfully.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-5 text-xs">
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              <span>Session & Security Rules</span>
            </h3>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                User Session Duration (Days)
              </label>
              <input
                type="number"
                defaultValue={30}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                User login sessions expire after 30 days of inactivity.
              </span>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Member Invitation Token Expiration (Hours)
              </label>
              <input
                type="number"
                defaultValue={72}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Invitation links automatically expire after 72 hours.
              </span>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl transition-colors"
            >
              Save Platform Configuration
            </button>
          </div>
        </form>
      </div>
    </SuperadminLayout>
  );
}
