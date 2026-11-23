"use client";

import React, { useState } from "react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addDays,
} from "date-fns";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CheckCircle2, Clock, XCircle, Eye } from "lucide-react";
import { formatNaira } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/Badge";

interface CalendarDeposit {
  id: string;
  transactionRef: string;
  amount: number;
  platformFee: number;
  totalAmount: number;
  paymentDate: string | Date;
  status: "APPROVED" | "PENDING" | "REJECTED";
  categoryName: string;
  paymentMethod: string;
  reviewNotes?: string | null;
  receiptUrl?: string | null;
}

interface ContributionCalendarProps {
  deposits: CalendarDeposit[];
}

export function ContributionCalendar({ deposits }: ContributionCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [dayDetailsModalOpen, setDayDetailsModalOpen] = useState(false);

  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  // Calendar dates generation
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  // Group deposits by date string YYYY-MM-DD
  const depositsByDate: Record<string, CalendarDeposit[]> = {};
  for (const dep of deposits) {
    const dStr = format(new Date(dep.paymentDate), "yyyy-MM-dd");
    if (!depositsByDate[dStr]) depositsByDate[dStr] = [];
    depositsByDate[dStr].push(dep);
  }

  // Monthly summary for current displayed month (approved only)
  const approvedInMonth = deposits.filter((d) => {
    const depDate = new Date(d.paymentDate);
    return isSameMonth(depDate, currentMonth) && d.status === "APPROVED";
  });
  const monthlyApprovedTotal = approvedInMonth.reduce((sum, d) => sum + d.amount, 0);

  // Render day cells
  const rows = [];
  let days = [];
  let day = startDate;

  while (day <= endDate) {
    for (let i = 0; i < 7; i++) {
      const cloneDay = day;
      const dateKey = format(cloneDay, "yyyy-MM-dd");
      const dayDeposits = depositsByDate[dateKey] || [];

      const hasApproved = dayDeposits.some((d) => d.status === "APPROVED");
      const hasPending = dayDeposits.some((d) => d.status === "PENDING");
      const hasRejected = dayDeposits.some((d) => d.status === "REJECTED");

      const isCurrentMonth = isSameMonth(cloneDay, monthStart);
      const isToday = isSameDay(cloneDay, new Date());

      days.push(
        <div
          key={dateKey}
          onClick={() => {
            if (dayDeposits.length > 0) {
              setSelectedDate(cloneDay);
              setDayDetailsModalOpen(true);
            }
          }}
          className={`min-h-[64px] sm:min-h-[76px] p-1.5 sm:p-2 border border-slate-100 rounded-xl flex flex-col justify-between transition-all relative ${
            !isCurrentMonth ? "bg-slate-50/60 opacity-40" : "bg-white hover:border-slate-300"
          } ${dayDeposits.length > 0 ? "cursor-pointer hover:shadow-xs" : ""} ${
            isToday ? "ring-2 ring-amber-400" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold ${
                isToday
                  ? "w-6 h-6 rounded-full bg-slate-900 text-amber-400 flex items-center justify-center font-bold"
                  : isCurrentMonth
                  ? "text-slate-800"
                  : "text-slate-400"
              }`}
            >
              {format(cloneDay, "d")}
            </span>

            {/* Indicator dots */}
            <div className="flex items-center gap-1">
              {hasApproved && <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-xs" title="Approved Deposit" />}
              {hasPending && <span className="w-2 h-2 rounded-full bg-amber-500 shadow-xs animate-pulse" title="Pending Deposit" />}
              {hasRejected && <span className="w-2 h-2 rounded-full bg-rose-500 shadow-xs" title="Rejected Deposit" />}
            </div>
          </div>

          {/* Amount Badge */}
          {dayDeposits.length > 0 && (
            <div className="mt-1">
              {hasApproved && (
                <div className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded truncate">
                  ₦{dayDeposits.filter((d) => d.status === "APPROVED").reduce((s, d) => s + d.amount, 0).toLocaleString()}
                </div>
              )}
              {hasPending && !hasApproved && (
                <div className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1 py-0.5 rounded truncate">
                  Pending
                </div>
              )}
              {hasRejected && !hasApproved && !hasPending && (
                <div className="text-[10px] font-semibold text-rose-700 bg-rose-50 px-1 py-0.5 rounded truncate">
                  Rejected
                </div>
              )}
            </div>
          )}
        </div>
      );
      day = addDays(day, 1);
    }
    rows.push(
      <div key={day.toISOString()} className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {days}
      </div>
    );
    days = [];
  }

  const selectedDayDeposits = selectedDate
    ? depositsByDate[format(selectedDate, "yyyy-MM-dd")] || []
    : [];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Calendar Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center font-bold">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              {format(currentMonth, "MMMM yyyy")}
            </h3>
            <p className="text-xs text-slate-500 font-medium">Interactive Contribution Activity</p>
          </div>
        </div>

        {/* Month Navigation & Summary */}
        <div className="flex items-center justify-between sm:justify-end gap-3">
          <div className="text-left sm:text-right px-3 py-1 bg-white border border-slate-200 rounded-xl">
            <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">
              Month Confirmed Total
            </span>
            <span className="text-xs font-extrabold text-emerald-700">
              {formatNaira(monthlyApprovedTotal)}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
            <button
              onClick={prevMonth}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextMonth}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 py-2 border-b border-slate-100 bg-white flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Confirmed / Approved
        </span>
        <span className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Pending Admin Review
        </span>
        <span className="flex items-center gap-1.5 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Rejected Payment
        </span>
        <span className="text-[11px] text-slate-400 italic ml-auto hidden sm:inline">
          Click any highlighted date to inspect transaction details
        </span>
      </div>

      {/* Weekday Labels */}
      <div className="p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-1.5 text-center">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((w) => (
            <span key={w} className="text-[11px] font-bold text-slate-400 uppercase py-1">
              {w}
            </span>
          ))}
        </div>
        <div className="space-y-1 sm:space-y-1.5">{rows}</div>
      </div>

      {/* Date Details Modal */}
      <Modal
        isOpen={dayDetailsModalOpen}
        onClose={() => setDayDetailsModalOpen(false)}
        title={selectedDate ? `Payments on ${format(selectedDate, "MMMM d, yyyy")}` : "Payment Details"}
        maxWidth="md"
      >
        <div className="space-y-3">
          {selectedDayDeposits.map((dep) => (
            <div
              key={dep.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-slate-800">
                  {dep.transactionRef}
                </span>
                <StatusBadge status={dep.status} size="sm" />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">Category</span>
                  <span className="font-semibold text-slate-800">{dep.categoryName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Method</span>
                  <span className="font-medium text-slate-700">{dep.paymentMethod.replace("_", " ")}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Contribution</span>
                  <span className="font-bold text-slate-900">{formatNaira(dep.amount)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Total Paid (inc. fee)</span>
                  <span className="font-bold text-emerald-700">{formatNaira(dep.totalAmount)}</span>
                </div>
              </div>

              {dep.reviewNotes && (
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
                  <span className="font-semibold block text-[10px] text-slate-400 uppercase">
                    Admin Note / Reason:
                  </span>
                  <span>{dep.reviewNotes}</span>
                </div>
              )}

              {dep.receiptUrl && (
                <div className="pt-1">
                  <a
                    href={dep.receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-amber-600 font-semibold hover:underline"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Uploaded Receipt
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
