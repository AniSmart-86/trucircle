import React from "react";

interface BadgeProps {
  status: string;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: BadgeProps) {
  const norm = status.toUpperCase();

  const styles: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    APPROVED: {
      bg: "bg-emerald-50 border-emerald-200 text-emerald-700",
      dot: "bg-emerald-500",
      label: "Approved",
    },
    PENDING: {
      bg: "bg-amber-50 border-amber-200 text-amber-700",
      dot: "bg-amber-500",
      label: "Pending Verification",
    },
    REJECTED: {
      bg: "bg-rose-50 border-rose-200 text-rose-700",
      dot: "bg-rose-500",
      label: "Rejected",
    },
    ACTIVE: {
      bg: "bg-emerald-50 border-emerald-200 text-emerald-700",
      dot: "bg-emerald-500",
      label: "Active",
    },
    SUSPENDED: {
      bg: "bg-rose-50 border-rose-200 text-rose-700",
      dot: "bg-rose-500",
      label: "Suspended",
    },
    PENDING_INVITATION: {
      bg: "bg-blue-50 border-blue-200 text-blue-700",
      dot: "bg-blue-500",
      label: "Pending Invite",
    },
    ACCEPTED: {
      bg: "bg-emerald-50 border-emerald-200 text-emerald-700",
      dot: "bg-emerald-500",
      label: "Accepted",
    },
    EXPIRED: {
      bg: "bg-slate-100 border-slate-300 text-slate-600",
      dot: "bg-slate-400",
      label: "Expired",
    },
    REVOKED: {
      bg: "bg-slate-100 border-slate-300 text-slate-600",
      dot: "bg-slate-400",
      label: "Revoked",
    },
  };

  const style = styles[norm] || {
    bg: "bg-slate-50 border-slate-200 text-slate-700",
    dot: "bg-slate-400",
    label: status,
  };

  const sizeClasses = size === "sm" ? "text-xs py-0.5 px-2" : "text-xs py-1 px-2.5 font-medium";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${style.bg} ${sizeClasses}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      <span>{style.label}</span>
    </span>
  );
}
