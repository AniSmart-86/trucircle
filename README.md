# Trucircle - Multi-Tenant Contribution Management SaaS

A modern, mobile-first SaaS application for managing group contributions, financial records, member support funds, and association activities with strict multi-tenant isolation, automated platform fee calculations, and transparent double-entry financial ledgers in **Nigerian Naira (₦)**.

---

## 🌟 Key Platform Features

### 1. Multi-Tenant Architecture & Strict Isolation
- Every association, alumni group, and community operates within its own isolated workspace.
- Association administrators and members cannot access or query another association's financial records or data.
- Strict database and API-level tenant validation (`associationId` filters and token claims).
- The **Superadmin** has global oversight across all associations, administrators, and audit trails.

### 2. Three Distinct User Roles

| Role | Access Level & Key Capabilities |
|---|---|
| **Superadmin** | Controls the entire SaaS platform. Manages associations (create, suspend, reactivate), administrators, subscription tiers, platform fee revenues, and immutable audit logs. |
| **Admin** | Association-level administrator. Manages member invitations (72-hour tokens), reviews and verifies member deposit submissions (with receipt inspection and double-approval prevention), records member deductions with audit justification, configures contribution categories, schedules meetings, and publishes announcements. |
| **Member** | Mobile-first portal. Four financial overview cards (in ₦ Naira), interactive contribution calendar, Make Deposit modal with transparent fee calculation and receipt upload, contribution history table with Excel export, rejection reason viewer with linked resubmission tracking, group contributor analytics, and personal statements. |

---

## 🚀 Technology Stack

- **Framework:** Next.js 16 (App Router) & TypeScript
- **Styling:** Tailwind CSS & shadcn/ui design language
- **Database:** PostgreSQL with Neon
- **ORM:** Prisma Client
- **Authentication:** Secure HTTP-only cookies, password hashing (`bcryptjs`), and JWT session tokens (`jose`)
- **Visuals & Charts:** Recharts
- **Icons:** Lucide React
- **Receipt Storage:** Cloudinary cloud storage & high-fidelity Data URI preview fallback
- **Spreadsheet Export:** SheetJS (`xlsx`) for XLSX exports
- **Transactional Email:** Resend API for 72-hour invitation links & status updates

---

## 📁 Application Structure

```
contribution-app/
├── prisma/
│   ├── schema.prisma              # PostgreSQL schema with multi-tenant relations
│   ├── schema.postgresql.prisma   # PostgreSQL Neon configuration
│   └── seed.ts                    # Realistic seed script for 3 roles & multi-tenancy
├── src/
│   ├── app/
│   │   ├── page.tsx               # Public landing page
│   │   ├── login/page.tsx         # Secure login with role-based routing & demo accounts
│   │   ├── accept-invitation/     # 72-hour invitation registration link page
│   │   ├── member/                # Member Portal
│   │   │   ├── dashboard/page.tsx # 4 financial cards (₦) & Interactive calendar
│   │   │   ├── history/page.tsx   # Searchable deposit table & Excel export
│   │   │   ├── analytics/page.tsx # Monthly trends & Group contributor breakdown
│   │   │   ├── notifications/page.tsx
│   │   │   ├── profile/page.tsx
│   │   │   └── statements/page.tsx
│   │   ├── admin/                 # Association Admin Portal
│   │   │   ├── dashboard/page.tsx # Financial overview & verification queue
│   │   │   ├── deposits/page.tsx  # Deposit verification & receipt inspection
│   │   │   ├── members/page.tsx   # Member directory, invitations, suspensions
│   │   │   ├── deductions/page.tsx# Traceable deductions ledger
│   │   │   ├── categories/page.tsx# Dues & support fund categories
│   │   │   ├── financial-reports/page.tsx # Double-entry statement & contributor audit
│   │   │   ├── meetings/page.tsx  # Meeting dates, venues, and attendance fees
│   │   │   ├── announcements/page.tsx
│   │   │   └── settings/page.tsx  # Association platform fee rules & reminders
│   │   ├── superadmin/            # Platform Superadmin Portal
│   │   │   ├── dashboard/page.tsx # Platform master overview & revenue
│   │   │   ├── associations/page.tsx # Tenant management & workspace lock
│   │   │   ├── administrators/page.tsx # Admin suspension & session revocation
│   │   │   ├── subscriptions/page.tsx  # SaaS billing tiers
│   │   │   ├── activity-logs/page.tsx  # Append-only audit & auth logs
│   │   │   └── settings/page.tsx
│   │   └── api/                   # RESTful Backend API Endpoints
│   │       ├── auth/              # Login, Logout, Me, Accept-Invitation
│   │       ├── member/            # Dashboard, Deposits, Resubmit, Analytics
│   │       ├── admin/             # Dashboard, Deposits Review, Members, Deductions
│   │       ├── superadmin/        # Associations, Admins, Logs, Subscriptions
│   │       └── upload/            # Secure receipt uploader
│   ├── components/
│   │   ├── layouts/               # Responsive layouts for Member, Admin, Superadmin
│   │   ├── member/                # DepositModal, ContributionCalendar, RejectionModal, ResubmitModal
│   │   └── ui/                    # Modal, Badge, etc.
│   ├── lib/
│   │   ├── auth.ts                # Session verification & tenant authorization
│   │   ├── prisma.ts              # Global Prisma client singleton
│   │   ├── utils.ts               # ₦ Naira formatting, platform fee rules, references
│   │   └── email.ts               # Resend transactional emails
│   └── types/
│       └── index.ts               # Shared TypeScript interfaces & types
└── .env                           # Environment configuration
```

---





### 2. Database Migration & Seed
Run:
```bash
pnpm prisma db push
pnpm prisma:seed
```

### 3. Start Development Server
```bash
pnpm dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## ✅ Acceptance Criteria Verification

1. **Invitation-Only Member Registration:** Administrator invites members via email with a unique 72-hour link; uninvited registrations are prohibited.
2. **Tenant Isolation:** Association A administrators and members cannot view Association B data.
3. **Pending Exclusions:** Pending and rejected payments do not increment confirmed contribution totals.
4. **Deposit Review & Audit:** Approvals and rejections are immutable, prevent double approval, and record admin notes.
5. **Rejection Resubmission:** Rejected payments allow members to review reasons and resubmit with new receipts without destroying original audit records.
6. **Contribution Calendar:** Visual indicators for Approved (Emerald), Pending (Amber), and Rejected (Rose) payment dates with day inspection modals.
7. **Excel Exports:** XLSX downloads for member history and administrator monthly contributor reports.
8. **Suspension Safety:** Member and association suspensions revoke active sessions while preserving 100% of historical financial data.
