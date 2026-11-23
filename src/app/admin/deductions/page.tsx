"use client";

import React, { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { formatNaira } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import {
  MinusCircle,
  PlusCircle,
  Search,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Calendar,
  Building2,
  User,
} from "lucide-react";
import { format } from "date-fns";

export default function AdminDeductionsPage() {
  const [deductions, setDeductions] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);

  // Form State
  const [memberId, setMemberId] = useState("");
  const [category, setCategory] = useState("Group Expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [deductionType, setDeductionType] = useState("MEMBER_BALANCE");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDeductions = () => {
    setLoading(true);
    fetch("/api/admin/deductions")
      .then((r) => r.json())
      .then((res) => {
        setDeductions(res.deductions || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));

    fetch("/api/admin/members")
      .then((r) => r.json())
      .then((res) => {
        setMembers(res.members || []);
        if (res.members?.length > 0 && !memberId) {
          setMemberId(res.members[0].id);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchDeductions();
  }, []);

  const handleRecordDeduction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || parseFloat(amount) <= 0) {
      setError("Please enter a valid deduction amount.");
      return;
    }
    if (!description.trim()) {
      setError("Please provide a reason or description.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/deductions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId,
          category,
          amount: parseFloat(amount),
          date,
          description: description.trim(),
          deductionType,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to record deduction");

      setIsRecordModalOpen(false);
      setAmount("");
      setDescription("");
      fetchDeductions();
    } catch (err: any) {
      setError(err?.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Deduction & Expense Ledger
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Record agreed group expenses, fines, or member balance adjustments with complete audit traceability.
            </p>
          </div>

          <button
            onClick={() => {
              setIsRecordModalOpen(true);
              setError(null);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4 text-amber-400" />
            <span>Record New Deduction</span>
          </button>
        </div>

        {/* Info Banner */}
        <div className="p-4 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-700 space-y-1">
          <p className="font-bold text-slate-900">Separate Financial Ledger Guarantee</p>
          <p>
            Deductions are maintained in a separate ledger from contribution records. They never silently alter or overwrite a member's deposit history. Every deduction is uniquely referenced, assigned to an administrator, and visible to the affected member.
          </p>
        </div>

        {/* Deductions Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 border-b border-slate-200/80 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Deduction Ref</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4">Description / Reason</th>
                  <th className="py-3 px-4">Recorded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deductions.map((ded) => (
                  <tr key={ded.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {ded.reference}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {format(new Date(ded.date), "MMM d, yyyy")}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {ded.member?.fullName}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {ded.category}
                    </td>
                    <td className="py-3.5 px-4 font-black text-rose-600">
                      -{formatNaira(ded.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {ded.deductionType === "MEMBER_BALANCE"
                          ? "Member Balance"
                          : ded.deductionType === "GROUP_FUNDS"
                          ? "Group Funds"
                          : "Member & Group"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate" title={ded.description}>
                      {ded.description}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                      {ded.recordedBy?.fullName}
                    </td>
                  </tr>
                ))}
                {deductions.length === 0 && !loading && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No deductions or adjustments recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Record Deduction Modal */}
      <Modal
        isOpen={isRecordModalOpen}
        onClose={() => setIsRecordModalOpen(false)}
        title="Record Member Deduction"
        description="Creates a traceable debit adjustment in the financial ledger."
        maxWidth="md"
      >
        <form onSubmit={handleRecordDeduction} className="space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Select Member <span className="text-rose-500">*</span>
            </label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 font-semibold focus:ring-2 focus:ring-slate-900"
              required
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Deduction Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900"
              >
                <option value="Group Expense">Group Expense</option>
                <option value="Member Loan / Disbursement">Disbursement / Loan</option>
                <option value="Agreed Adjustment">Agreed Adjustment</option>
                <option value="Disciplinary Fine">Disciplinary Fine</option>
                <option value="Event Venue Share">Event Venue Share</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Amount (₦) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="100"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5,000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-bold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Deduction Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-900"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Deduction Scope</label>
              <select
                value={deductionType}
                onChange={(e) => setDeductionType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900"
              >
                <option value="MEMBER_BALANCE">Reduces Member Balance</option>
                <option value="GROUP_FUNDS">Reduces Group Funds</option>
                <option value="BOTH">Reduces Both Member & Group</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Description & Agreed Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Approved disbursement for wedding support / disciplinary fine per meeting minutes..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsRecordModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl flex items-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>Record Deduction</span>
            </button>
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}
