"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  CheckCircle2,
  ArrowRight,
  UserPlus,
  Users,
  Receipt,
  Calendar,
  Bell,
  FileSpreadsheet,
  ShieldCheck,
  BookOpen,
  HandCoins,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-amber-400 selection:text-slate-950">
      {/* Navigation */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/utuego-logo.png"
              alt="Utuego"
              width={36}
              height={36}
              className="rounded-xl object-contain"
            />
            <span className="font-extrabold text-slate-900 text-lg tracking-tight">
              Utuego
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-3.5 py-2 text-slate-700 hover:text-slate-900 font-semibold text-xs rounded-xl hover:bg-slate-100 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5 text-amber-400" />
              <span>Register Your Group</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-32 bg-gradient-to-b from-white to-slate-50 border-b border-slate-200/60">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute left-1/2 top-0 -translate-x-1/2 w-[800px] h-[500px] bg-amber-400/8 rounded-full blur-3xl" />
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-6">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>Built for Nigerian groups & cooperatives</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight">
            Stop Chasing Members.
            <br />
            <span className="text-amber-500">Run Your Group</span> with
            Full Transparency.
          </h1>

          <p className="mt-5 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Utuego gives your Ajo, Esusu, alumni, cooperative, or welfare group a
            digital home — with a shared ledger, payment tracking, member
            management, and automatic reminders. No more scattered spreadsheets or
            missing cash.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/register"
              className="w-full sm:w-auto px-7 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm rounded-2xl shadow-xl transition-all transform active:scale-95 flex items-center justify-center gap-2"
            >
              <span>Register Your Group — Free</span>
              <ArrowRight className="w-4 h-4 text-amber-400" />
            </Link>

            <Link
              href="/login"
              className="w-full sm:w-auto px-7 py-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 font-bold text-sm rounded-2xl shadow-xs transition-colors flex items-center justify-center"
            >
              Sign In to Your Workspace
            </Link>
          </div>
        </div>
      </section>

      {/* Problem / Solution Section */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            The Problems Every Group Faces
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Utuego was built to solve the exact frustrations that break
            group trust and cause conflicts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Problem 1 */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center">
              <HandCoins className="w-6 h-6 text-rose-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-1">
                The Problem
              </p>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                "Nobody knows where the money went"
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Cash is collected, spent, and no one has a clear record. Members
                argue. Trust erodes. The group falls apart.
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">
                Utuego Solves It
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every deposit, approval, and deduction is recorded with timestamps
                and receipts — visible to all members in real time.
              </p>
            </div>
          </div>

          {/* Problem 2 */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center">
              <Bell className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-1">
                The Problem
              </p>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                "Some members never pay on time"
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Constant WhatsApp reminders go ignored. Admins spend hours
                chasing individuals instead of managing the group.
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">
                Utuego Solves It
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Automated reminders go out before deadlines. Members see their
                personal contribution calendar and pending status at a glance.
              </p>
            </div>
          </div>

          {/* Problem 3 */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center">
              <FileSpreadsheet className="w-6 h-6 text-blue-500" />
            </div>
            <div>
              <p className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-1">
                The Problem
              </p>
              <h3 className="text-base font-bold text-slate-900 mb-2">
                "Paper records get lost or altered"
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Handwritten ledgers go missing. Spreadsheets get corrupted. No
                audit trail means disputes can never be settled fairly.
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1">
                Utuego Solves It
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Immutable digital ledger with an admin approval workflow. Export
                full financial reports to Excel any time, for any month.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Up & Running in Minutes
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              No technical knowledge needed. Set up your group workspace in three
              simple steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                icon: UserPlus,
                title: "Register Your Group",
                desc: "Create a free workspace for your association, cooperative, Ajo, or any contribution group. You become the admin instantly.",
              },
              {
                step: "02",
                icon: Users,
                title: "Invite Your Members",
                desc: "Send secure one-click invitation links to your members. They register in seconds and access their personal portal.",
              },
              {
                step: "03",
                icon: Receipt,
                title: "Collect & Track",
                desc: "Members submit payments with proof. You approve or query. Everyone sees the live group balance — zero confusion.",
              },
            ].map((item) => (
              <div key={item.step} className="flex gap-5">
                <div className="shrink-0">
                  <span className="text-4xl font-black text-amber-500/30 font-mono leading-none">
                    {item.step}
                  </span>
                </div>
                <div>
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-3">
                    <item.icon className="w-5 h-5 text-amber-400" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features List */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
              Everything your group needs, nothing it doesn't.
            </h2>
            <p className="text-sm text-slate-500 mb-8 leading-relaxed">
              Designed specifically for the way Nigerian groups operate —
              with a clear approval workflow, receipt uploads, and ₦ naira
              figures throughout.
            </p>
            <ul className="space-y-3">
              {[
                "Member contribution calendar with daily, monthly & custom cycles",
                "Admin approval workflow with receipt upload verification",
                "Shared group balance visible to every member",
                "Deduction & expense ledger separate from contributions",
                "Automated payment reminders before deadlines",
                "Full transaction history & Excel export for any period",
                "Secure invitation links — no public sign-up for members",
                "Announcements board to communicate with your group",
              ].map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Who it's for */}
          <div className="bg-slate-900 rounded-3xl p-8 text-white space-y-5">
            <h3 className="text-lg font-extrabold text-white">Who Uses Utuego?</h3>
            {[
              {
                icon: BookOpen,
                title: "Alumni Associations",
                desc: "Annual dues, project funds, welfare contributions — all in one place.",
              },
              {
                icon: HandCoins,
                title: "Ajo & Esusu Groups",
                desc: "Rotating savings with full payment records. Everyone knows their turn and balance.",
              },
              {
                icon: ShieldCheck,
                title: "Cooperatives & Unions",
                desc: "Member share tracking, loan contributions, and scheduled reminders.",
              },
              {
                icon: Users,
                title: "Church & Community Welfare",
                desc: "Transparent welfare fund management that builds trust and accountability.",
              },
            ].map((group) => (
              <div key={group.title} className="flex gap-4">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
                  <group.icon className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{group.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    {group.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 bg-gradient-to-r from-amber-500 to-amber-600">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight mb-3">
            Your group deserves better than spreadsheets.
          </h2>
          <p className="text-sm text-slate-900/70 mb-8 max-w-xl mx-auto">
            Join groups already using Utuego to run transparent, trusted, and
            stress-free contributions. Free for up to 10 members.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-8 py-4 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm rounded-2xl shadow-xl transition-all transform active:scale-95"
          >
            <span>Start for Free — Register Now</span>
            <ArrowRight className="w-4 h-4 text-amber-400" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Image
              src="/utuego-logo.png"
              alt="Utuego"
              width={28}
              height={28}
              className="rounded-lg object-contain"
            />
            <span className="font-extrabold text-slate-900 text-sm">Utuego</span>
          </div>
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} Utuego. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <Link href="/login" className="hover:text-slate-900 transition-colors">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-slate-900 transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
