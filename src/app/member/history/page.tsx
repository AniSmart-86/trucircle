"use client";

import React, { useState, useEffect } from "react";
import { MemberLayout } from "@/components/layouts/MemberLayout";
import { formatNaira } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { RejectionModal } from "@/components/member/RejectionModal";
import { ResubmitModal } from "@/components/member/ResubmitModal";
import { DepositModal } from "@/components/member/DepositModal";
import * as XLSX from "xlsx";
import {
  Search,
  Filter,
  Download,
  Eye,
  AlertTriangle,
  RotateCcw,
  CheckCircle,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  Receipt,
  FileText,
} from "lucide-react";
import { format } from "date-fns";

export default function MemberHistoryPage() {
  const [deposits, setDeposits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [categories, setCategories] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modals
  const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);
  const [selectedRejectionDeposit, setSelectedRejectionDeposit] = useState<any | null>(null);
  const [selectedResubmitDeposit, setSelectedResubmitDeposit] = useState<any | null>(null);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [viewDetailsDeposit, setViewDetailsDeposit] = useState<any | null>(null);

  const fetchHistory = () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: page.toString(),
      limit: "10",
      status: statusFilter,
      categoryId: categoryFilter,
      search,
    });

    fetch(`/api/member/deposits?${params.toString()}`)
      .then((r) => r.json())
      .then((res) => {
        setDeposits(res.deposits || []);
        if (res.pagination) {
          setTotalPages(res.pagination.totalPages || 1);
          setTotalCount(res.pagination.total || 0);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHistory();
    // Fetch categories for filter
    fetch("/api/admin/categories")
      .then((r) => r.json())
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, [page, statusFilter, categoryFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchHistory();
  };

  // Excel Export
  const handleExportExcel = () => {
    if (deposits.length === 0) return;

    const exportRows = deposits.map((d) => ({
      "Transaction ID": d.transactionRef,
      "Payment Date": format(new Date(d.paymentDate), "yyyy-MM-dd"),
      "Contribution Category": d.category?.name || "Contribution",
      "Amount (NGN)": d.amount,
      "Payment Status": d.status,
      "Payment Method": d.paymentMethod,
      "Approval Date": d.reviewedAt ? format(new Date(d.reviewedAt), "yyyy-MM-dd HH:mm") : "N/A",
      "Admin Reviewer": d.reviewedBy?.fullName || "N/A",
      "Review Notes": d.reviewNotes || "N/A",
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Contributions");
    XLSX.writeFile(
      workbook,
      `My_Contribution_History_${format(new Date(), "yyyy-MM-dd")}.xlsx`
    );
  };

  return (
    <MemberLayout onOpenDepositModal={() => setIsDepositModalOpen(true)}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Contribution History
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Search, filter, inspect receipts, and export your personal payment history.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportExcel}
              disabled={deposits.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export to Excel (XLSX)</span>
            </button>

            <button
              onClick={() => setIsDepositModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors"
            >
              <PlusCircle className="w-4 h-4 text-amber-400" />
              <span>Make Deposit</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-3">
          {/* Search form */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Transaction ID or keyword..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-hidden transition-all"
            />
          </form>

          {/* Status Filter */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full md:w-44 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:ring-2 focus:ring-slate-900 focus:outline-hidden transition-all"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved Only</option>
              <option value="PENDING">Pending Verification</option>
              <option value="REJECTED">Rejected</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full md:w-44 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:ring-2 focus:ring-slate-900 focus:outline-hidden transition-all"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table View */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/60 border-b border-slate-200/80 text-slate-500 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deposits.map((dep) => (
                  <tr key={dep.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {dep.transactionRef}
                      {dep.isResubmission && (
                        <span className="block text-[9px] text-amber-600 font-sans font-medium">
                          (Resubmission)
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {format(new Date(dep.paymentDate), "MMM d, yyyy")}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {dep.category?.name}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {formatNaira(dep.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={dep.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* View Receipt */}
                        {dep.receiptUrl && (
                          <button
                            onClick={() => setSelectedReceiptUrl(dep.receiptUrl)}
                            title="View Receipt"
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                          >
                            <Receipt className="w-4 h-4" />
                          </button>
                        )}

                        {/* If Rejected: Rejection Reason button */}
                        {dep.status === "REJECTED" && (
                          <button
                            onClick={() => setSelectedRejectionDeposit(dep)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] border border-rose-200 transition-colors"
                          >
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            <span>View Reason</span>
                          </button>
                        )}

                        {/* View Details */}
                        <button
                          onClick={() => setViewDetailsDeposit(dep)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors"
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {deposits.length === 0 && !loading && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No contribution records found matching your query.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {deposits.length} of {totalCount} records
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-slate-700 px-2">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Receipt View Modal */}
      <Modal
        isOpen={!!selectedReceiptUrl}
        onClose={() => setSelectedReceiptUrl(null)}
        title="Uploaded Payment Receipt"
        maxWidth="lg"
      >
        <div className="flex flex-col items-center">
          {selectedReceiptUrl?.startsWith("data:application/pdf") ? (
            <div className="p-6 text-center">
              <FileText className="w-12 h-12 text-amber-500 mx-auto mb-2" />
              <p className="text-xs text-slate-700 mb-3">PDF Receipt Document</p>
              <a
                href={selectedReceiptUrl}
                download="payment-receipt.pdf"
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
              >
                Download PDF
              </a>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedReceiptUrl || ""}
              alt="Payment Receipt"
              className="max-h-[70vh] rounded-xl object-contain border border-slate-200"
            />
          )}
        </div>
      </Modal>

      {/* Full Deposit Details Modal */}
      <Modal
        isOpen={!!viewDetailsDeposit}
        onClose={() => setViewDetailsDeposit(null)}
        title="Deposit Transaction Details"
        description={viewDetailsDeposit?.transactionRef}
        maxWidth="md"
      >
        {viewDetailsDeposit && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-700">Verification Status</span>
              <StatusBadge status={viewDetailsDeposit.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[10px]">Category</span>
                <span className="font-bold text-slate-900">{viewDetailsDeposit.category?.name}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Payment Method</span>
                <span className="font-medium text-slate-700">{viewDetailsDeposit.paymentMethod}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Contribution Amount</span>
                <span className="font-extrabold text-slate-900">{formatNaira(viewDetailsDeposit.amount)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Platform Fee</span>
                <span className="font-semibold text-amber-600">{formatNaira(viewDetailsDeposit.platformFee)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Total Paid</span>
                <span className="font-extrabold text-emerald-700">{formatNaira(viewDetailsDeposit.totalAmount)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Payment Date</span>
                <span className="font-medium text-slate-700">
                  {format(new Date(viewDetailsDeposit.paymentDate), "PPP")}
                </span>
              </div>
            </div>

            {viewDetailsDeposit.externalRef && (
              <div className="p-3 rounded-xl bg-slate-50 text-slate-700">
                <span className="text-[10px] text-slate-400 uppercase block font-bold">Bank Reference</span>
                <span className="font-mono">{viewDetailsDeposit.externalRef}</span>
              </div>
            )}

            {viewDetailsDeposit.reviewNotes && (
              <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-200 text-slate-800">
                <span className="text-[10px] text-amber-800 uppercase block font-bold">Admin Review Notes</span>
                <span>{viewDetailsDeposit.reviewNotes}</span>
              </div>
            )}

            {viewDetailsDeposit.receiptUrl && (
              <button
                onClick={() => {
                  setSelectedReceiptUrl(viewDetailsDeposit.receiptUrl);
                  setViewDetailsDeposit(null);
                }}
                className="w-full py-2 bg-slate-900 text-white font-semibold rounded-xl flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4" />
                <span>View Attached Receipt</span>
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* Rejection Details Modal */}
      <RejectionModal
        isOpen={!!selectedRejectionDeposit}
        onClose={() => setSelectedRejectionDeposit(null)}
        deposit={selectedRejectionDeposit}
        onOpenResubmit={(dep) => setSelectedResubmitDeposit(dep)}
      />

      {/* Resubmit Payment Modal */}
      <ResubmitModal
        isOpen={!!selectedResubmitDeposit}
        onClose={() => setSelectedResubmitDeposit(null)}
        deposit={selectedResubmitDeposit}
        onSuccess={() => {
          fetchHistory();
          setSelectedResubmitDeposit(null);
        }}
      />

      {/* New Deposit Modal */}
      <DepositModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        categories={categories}
        platformFeePercent={1.5}
        platformFeeFixed={50}
        onSuccess={fetchHistory}
      />
    </MemberLayout>
  );
}
