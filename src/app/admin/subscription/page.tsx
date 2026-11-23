"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { formatNaira } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import {
  CreditCard,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Users,
  ShieldCheck,
  Calendar,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { format } from "date-fns";
import confetti from "canvas-confetti";

function SubscriptionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchSubscriptionData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/subscription");
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to load subscription info");
      setData(resData);
    } catch (err: any) {
      setError(err?.message || "Error loading subscription details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptionData();
  }, []);

  // Handle Paystack callback verification if ?reference= or ?simulated_paystack_ref= is present in URL
  useEffect(() => {
    const reference = searchParams.get("reference") || searchParams.get("simulated_paystack_ref");
    if (reference) {
      verifyPayment(reference);
    }
  }, [searchParams]);

  const verifyPayment = async (reference: string) => {
    setIsVerifying(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/subscription/paystack/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Payment verification failed");

      setSuccessMessage(resData.message || "Yearly subscription activated successfully!");
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      fetchSubscriptionData();

      // Clean URL params
      router.replace("/admin/subscription");
    } catch (err: any) {
      setError(err?.message || "Failed to verify transaction reference");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleStartPaystackCheckout = async () => {
    setIsInitializing(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/admin/subscription/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Failed to initialize payment");

      if (resData.authorizationUrl) {
        // Redirect to Paystack secure checkout
        window.location.href = resData.authorizationUrl;
      } else {
        throw new Error("No payment checkout URL received");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to initialize Paystack checkout");
      setIsInitializing(false);
    }
  };

  const isSubscribed = data?.isSubscribed;
  const yearlyPrice = data?.planDetails?.yearlyPrice || 5000;
  const monthlyEquivalent = data?.planDetails?.monthlyEquivalent || (yearlyPrice / 12).toFixed(2);
  const memberUsage = data?.memberUsage;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Workspace Subscription
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage your association billing tier, member capacity, and annual Paystack subscription.
          </p>
        </div>

        {/* Alerts */}
        {isVerifying && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600 shrink-0" />
            <div>
              <p className="font-bold">Verifying Paystack Payment...</p>
              <p className="text-amber-700 text-[11px]">Confirming your transaction with Paystack and activating your yearly workspace plan.</p>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold">Subscription Active!</p>
              <p className="text-emerald-700 text-[11px]">{successMessage}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="font-bold">Error</p>
              <p className="text-rose-700 text-[11px]">{error}</p>
            </div>
          </div>
        )}

        {/* Current Plan Status Card */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Current Plan Status
              </span>
              <div className="flex items-center gap-2">
                <h3 className="text-2xl font-black text-slate-900">
                  {isSubscribed ? "Yearly Unlimited Subscription" : "Community Free Plan (Up to 10 Members)"}
                </h3>
                <span
                  className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                    isSubscribed
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {isSubscribed ? "Active Paid Plan" : "Free Tier"}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {isSubscribed && data?.subscription?.currentPeriodEnd
                  ? `Your subscription is active until ${format(new Date(data.subscription.currentPeriodEnd), "MMMM d, yyyy")} (${data.subscription.daysLeft} days remaining).`
                  : "Associations with up to 10 members use Akawo free. Subscribe annually to invite more than 10 members."}
              </p>
            </div>

            {!isSubscribed && (
              <button
                onClick={handleStartPaystackCheckout}
                disabled={isInitializing}
                className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-extrabold text-xs rounded-2xl shadow-md transition-all flex items-center gap-2 shrink-0 disabled:opacity-50"
              >
                {isInitializing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting Paystack...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Subscribe for {formatNaira(yearlyPrice)} / year</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Member Usage Progress */}
          <div className="mt-6 pt-5 border-t border-slate-100 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700">Member Quota Usage</span>
              <span className="font-extrabold text-slate-900">
                {isSubscribed
                  ? `${memberUsage?.memberCount || 0} Members (Unlimited Capacity)`
                  : `${memberUsage?.totalUsed || 0} / 10 Free Members Used`}
              </span>
            </div>

            {!isSubscribed && (
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    (memberUsage?.totalUsed || 0) >= 10 ? "bg-rose-500" : "bg-amber-500"
                  }`}
                  style={{
                    width: `${Math.min(100, ((memberUsage?.totalUsed || 0) / 10) * 100)}%`,
                  }}
                />
              </div>
            )}

            {!isSubscribed && memberUsage?.isLimitReached && (
              <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1.5 pt-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>You have reached the 10 member limit on the free plan. Further invitations will be blocked until you subscribe.</span>
              </p>
            )}
          </div>
        </div>

        {/* Pricing Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Free Tier Details */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Community Free Tier
              </span>
              {!isSubscribed && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                  Current Tier
                </span>
              )}
            </div>

            <div>
              <span className="text-3xl font-black text-slate-900">₦0</span>
              <span className="text-xs text-slate-400 font-medium"> / forever</span>
            </div>

            <p className="text-xs text-slate-500">
              Ideal for small community initiatives and new associations starting out.
            </p>

            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-700">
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
                <span>Excel data exports</span>
              </div>
            </div>
          </div>

          {/* Yearly Plan Details */}
          <div className="p-6 rounded-3xl bg-gradient-to-b from-amber-500/10 via-white to-white border-2 border-amber-500 shadow-md space-y-4 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-600 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Akawo Yearly Subscription
              </span>
              {isSubscribed && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                  Active
                </span>
              )}
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-slate-900">
                  {formatNaira(yearlyPrice)}
                </span>
                <span className="text-xs font-bold text-slate-500 uppercase">
                  / year
                </span>
              </div>
              <p className="text-xs font-semibold text-amber-700 mt-1">
                Only {formatNaira(parseFloat(monthlyEquivalent.toString()))} / month (billed annually at {formatNaira(yearlyPrice)})
              </p>
            </div>

            <p className="text-xs text-slate-600">
              No monthly plans. One simple, affordable yearly subscription for unlimited growth.
            </p>

            <div className="pt-3 border-t border-amber-200/60 space-y-2 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="font-bold text-slate-900">Invite unlimited members above 10</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Paystack secure payment (Debit Card, Bank Transfer, USSD)</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Double-entry ledgers & transparent financial reports</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Meeting dues & member attendance register</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Priority email & WhatsApp administrator support</span>
              </div>
            </div>

            <div className="pt-4 border-t border-amber-200/60">
              <button
                onClick={handleStartPaystackCheckout}
                disabled={isInitializing || isSubscribed}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2"
              >
                {isSubscribed ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Workspace Subscribed</span>
                  </>
                ) : isInitializing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Redirecting to Paystack...</span>
                  </>
                ) : (
                  <>
                    <span>Pay ({formatNaira(yearlyPrice)}/yr)</span>
                    <ArrowRight className="w-4 h-4 text-amber-400" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Subscription Payment Records */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Subscription Invoices & Payments</h3>
              <p className="text-xs text-slate-400">All yearly subscription payments processed </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 uppercase text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-5">Transaction Reference</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5">Amount</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Channel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.payments && data.payments.length > 0 ? (
                  data.payments.map((p: any) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-slate-900 font-bold">
                        {p.reference}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600">
                        {format(new Date(p.createdAt), "MMM d, yyyy")}
                      </td>
                      <td className="py-3.5 px-5 font-extrabold text-slate-900">
                        {formatNaira(p.amount)}
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={p.status} size="sm" />
                      </td>
                      <td className="py-3.5 px-5 text-slate-500 uppercase text-[10px] font-semibold">
                        {p.channel || "Paystack"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                      No subscription transactions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default function AdminSubscriptionPage() {
  return (
    <Suspense
      fallback={
        <AdminLayout>
          <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            <p className="text-xs font-semibold">Loading subscription details...</p>
          </div>
        </AdminLayout>
      }
    >
      <SubscriptionContent />
    </Suspense>
  );
}
