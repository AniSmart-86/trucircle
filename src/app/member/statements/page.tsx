"use client";

import React, { useState, useEffect } from "react";
import { MemberLayout } from "@/components/layouts/MemberLayout";
import { formatNaira } from "@/lib/utils";
import { Download, FileSpreadsheet, Printer, Calendar, Wallet, MinusCircle } from "lucide-react";
import * as XLSX from "xlsx";
import { format } from "date-fns";

export default function MemberStatementsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/member/dashboard")
      .then((r) => r.json())
      .then((res) => {
        setData(res);
        setLoading(false);
      });
  }, []);

  const deposits = data?.calendarDeposits?.filter((d: any) => d.status === "APPROVED") || [];
  const totalContributions = data?.overview?.myTotalContributions || 0;
  const totalDeductions = data?.overview?.myTotalDeductions || 0;
  const netContribution = totalContributions - totalDeductions;

  const handleExportExcel = () => {
    const rows = deposits.map((d: any) => ({
      "Transaction ID": d.transactionRef,
      Date: format(new Date(d.paymentDate), "yyyy-MM-dd"),
      Category: d.categoryName,
      Amount: d.amount,
      "Platform Fee": d.platformFee,
      "Total Paid": d.totalAmount,
      Method: d.paymentMethod,
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Statement");
    XLSX.writeFile(wb, `Financial_Statement_${format(new Date(), "yyyy-MM-dd")}.xlsx`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <MemberLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Personal Financial Statement
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Official summary of your confirmed contributions, deductions, and net position.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Excel (XLSX)</span>
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {/* Printable Statement Sheet */}
        <div className="p-6 sm:p-10 rounded-3xl bg-white border border-slate-200/80 shadow-md space-y-6 print:border-none print:shadow-none">
          <div className="flex items-center justify-between pb-6 border-b border-slate-200">
            <div>
              <h3 className="text-xl font-black text-slate-900">
                {data?.association?.name || "Association Workspace"}
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Member Official Statement of Account
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <span className="block font-bold text-slate-900">Generated on</span>
              <span>{format(new Date(), "PPP")}</span>
            </div>
          </div>

          {/* 3 Summary Cards */}
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-2 md:p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
              <span className="text-slate-500 font-bold block text-[8px] md:text-[10px] uppercase text-center">
                Total Confirmed Contributions
              </span>
              <span className="text-[8px] md:text-lg font-black text-emerald-800 block mt-1">
                {formatNaira(totalContributions)}
              </span>
            </div>

            <div className="p-2 md:p-4 rounded-2xl bg-rose-50 border border-rose-200">
              <span className="text-slate-500 font-bold block md:text-[10px] text-[8px] uppercase text-center">
                Total Deductions Recorded
              </span>
              <span className="md:text-lg text-[8px] font-black text-rose-800 block mt-1">
                -{formatNaira(totalDeductions)}
              </span>
            </div>

            <div className="p-2 md:p-4 rounded-2xl bg-slate-900 text-white">
              <span className="text-amber-400 font-bold block md:text-[10px] text-[8px] uppercase text-center">
                Net Contribution Balance
              </span>
              <span className="md:text-lg text-[8px] font-black text-amber-400 block mt-1">
                {formatNaira(netContribution)}
              </span>
            </div>
          </div>

          {/* Statement Line Items */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Approved Contribution Ledger Items
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Reference</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Amount</th>
                    <th className="py-2.5 px-3">Fee</th>
                    <th className="py-2.5 px-3">Total Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deposits.map((d: any) => (
                    <tr key={d.id}>
                      <td className="py-2.5 px-3 text-slate-600">
                        {format(new Date(d.paymentDate), "MMM d, yyyy")}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                        {d.transactionRef}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 font-medium">
                        {d.categoryName}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {formatNaira(d.amount)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">
                        {formatNaira(d.platformFee)}
                      </td>
                      <td className="py-2.5 px-3 font-extrabold text-emerald-700">
                        {formatNaira(d.totalAmount)}
                      </td>
                    </tr>
                  ))}
                  {deposits.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        No approved contributions to show.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </MemberLayout>
  );
}
