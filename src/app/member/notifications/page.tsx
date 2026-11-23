"use client";

import React, { useState, useEffect } from "react";
import { MemberLayout } from "@/components/layouts/MemberLayout";
import { Bell, CheckCheck, Megaphone, AlertTriangle, Wallet, Info } from "lucide-react";
import { format } from "date-fns";

export default function MemberNotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = () => {
    fetch("/api/member/notifications")
      .then((r) => r.json())
      .then((data) => {
        setNotifications(data.notifications || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAllAsRead = async () => {
    await fetch("/api/member/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllAsRead: true }),
    });
    fetchNotifications();
  };

  const markSingle = async (id: string) => {
    await fetch("/api/member/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetchNotifications();
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "DEPOSIT_APPROVED":
        return <Wallet className="w-5 h-5 text-emerald-600" />;
      case "DEPOSIT_REJECTED":
        return <AlertTriangle className="w-5 h-5 text-rose-600" />;
      case "ANNOUNCEMENT":
        return <Megaphone className="w-5 h-5 text-amber-600" />;
      default:
        return <Info className="w-5 h-5 text-blue-600" />;
    }
  };

  return (
    <MemberLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Notifications
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Updates on your deposits, announcements, and administrative activity.
            </p>
          </div>

          <button
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <CheckCheck className="w-4 h-4 text-slate-500" />
            <span>Mark all as read</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markSingle(n.id)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                !n.read
                  ? "bg-white border-amber-300 shadow-xs ring-1 ring-amber-100"
                  : "bg-white/70 border-slate-200 opacity-80"
              }`}
            >
              <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 shrink-0">
                {getIcon(n.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900 truncate">{n.title}</h4>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {format(new Date(n.createdAt), "MMM d, h:mm a")}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
              </div>
              {!n.read && (
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 mt-2" />
              )}
            </div>
          ))}

          {notifications.length === 0 && !loading && (
            <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
              <Bell className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="text-xs">You have no notifications at this time.</p>
            </div>
          )}
        </div>
      </div>
    </MemberLayout>
  );
}
