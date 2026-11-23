import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function main() {
  console.log("🌱 Starting Database Seeding for Akawo Multi-Tenant SaaS...");

  // Password hash for all sample accounts: "Password123!"
  const passwordHash = await bcrypt.hash("Password123!", 10);

  // 1. Subscription Plans (Free Tier up to 10 members, Yearly ₦5,000 above 10)
  console.log("Creating subscription plans...");
  const plans = [
    {
      name: "Community Free Tier",
      monthlyPrice: 0,
      annualPrice: 0,
      maxMembers: 10,
      storageLimitMb: 1000,
      features: JSON.stringify(["Up to 10 members free", "Daily & Monthly contributions", "Standard receipts", "Excel export"]),
    },
    {
      name: "Yearly Unlimited",
      monthlyPrice: 416.67,
      annualPrice: 5000,
      maxMembers: 99999,
      storageLimitMb: 50000,
      features: JSON.stringify(["Unlimited members above 10", "Paystack payment integration", "Audit logs", "Automated reminders", "Excel export"]),
    },
  ];

  // Set default subscription price in PlatformSetting
  await prisma.platformSetting.upsert({
    where: { key: "YEARLY_SUBSCRIPTION_PRICE" },
    update: { value: "5000" },
    create: {
      key: "YEARLY_SUBSCRIPTION_PRICE",
      value: "5000",
      label: "Default Yearly Subscription Price (₦)",
    },
  });

  for (const p of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { name: p.name },
      update: {},
      create: p,
    });
  }

  // 2. Superadmin Account
  console.log("Creating Superadmin...");
  const superadmin = await prisma.user.upsert({
    where: { email: "superadmin@saas.com" },
    update: {},
    create: {
      email: "superadmin@saas.com",
      passwordHash,
      fullName: "Platform Superadmin",
      role: "SUPERADMIN",
      status: "ACTIVE",
    },
  });

  // 3. Association 1: Unity Classmates Association
  console.log("Creating Association 1: Unity Classmates Association...");
  const unityAssoc = await prisma.association.upsert({
    where: { code: "unity" },
    update: {},
    create: {
      name: "Unity Classmates Association",
      code: "unity",
      description: "Class of 2015 Alumni and Welfare Support Association",
      currency: "NGN",
      currencySymbol: "₦",
      status: "ACTIVE",
      platformFeePercent: 0,
      platformFeeFixed: 0,
      maxMembers: 10,
    },
  });

  // Admin for Unity
  const unityAdmin = await prisma.user.upsert({
    where: { email: "admin.unity@saas.com" },
    update: {},
    create: {
      email: "admin.unity@saas.com",
      passwordHash,
      fullName: "Engr. Michael Adebayo",
      phone: "+2348030001122",
      role: "ADMIN",
      status: "ACTIVE",
      associationId: unityAssoc.id,
    },
  });

  // Categories for Unity Association (No amount attached)
  console.log("Creating Contribution Categories...");
  const catDaily = await prisma.contributionCategory.create({
    data: {
      associationId: unityAssoc.id,
      name: "Daily contribution",
      description: "Daily voluntary contributions and savings",
      targetAmount: 0,
      frequency: "DAILY",
      isMandatory: false,
      isActive: true,
    },
  });

  const catMonthly = await prisma.contributionCategory.create({
    data: {
      associationId: unityAssoc.id,
      name: "Monthly Contribution",
      description: "Regular monthly welfare contribution for association activities",
      targetAmount: 0,
      frequency: "MONTHLY",
      isMandatory: false,
      isActive: true,
    },
  });

  const catMeeting = await prisma.contributionCategory.create({
    data: {
      associationId: unityAssoc.id,
      name: "Meeting Fee",
      description: "General meeting refreshments and venue fee",
      targetAmount: 0,
      frequency: "MONTHLY",
      isMandatory: false,
      isActive: true,
    },
  });

  const catWedding = await prisma.contributionCategory.create({
    data: {
      associationId: unityAssoc.id,
      name: "Wedding Support",
      description: "Member welfare celebration support",
      targetAmount: 10000,
      frequency: "ONE_OFF",
      isMandatory: false,
      isActive: true,
    },
  });

  const catGraduation = await prisma.contributionCategory.create({
    data: {
      associationId: unityAssoc.id,
      name: "Graduation Support",
      description: "Support for member academic achievements",
      targetAmount: 5000,
      frequency: "ONE_OFF",
      isMandatory: false,
      isActive: true,
    },
  });

  const catChildbirth = await prisma.contributionCategory.create({
    data: {
      associationId: unityAssoc.id,
      name: "Childbirth Support",
      description: "New baby arrival solidarity fund",
      targetAmount: 5000,
      frequency: "ONE_OFF",
      isMandatory: false,
      isActive: true,
    },
  });

  const catBurial = await prisma.contributionCategory.create({
    data: {
      associationId: unityAssoc.id,
      name: "Burial Support",
      description: "Bereavement and condolence support",
      targetAmount: 5000,
      frequency: "ONE_OFF",
      isMandatory: false,
      isActive: true,
    },
  });

  // Members of Unity Association
  console.log("Creating Members for Unity...");
  const memberChinaza = await prisma.user.upsert({
    where: { email: "chinaza@unity.com" },
    update: {},
    create: {
      email: "chinaza@unity.com",
      passwordHash,
      fullName: "Chinaza Okafor",
      phone: "+2348051234567",
      role: "MEMBER",
      status: "ACTIVE",
      associationId: unityAssoc.id,
    },
  });

  const memberEmeka = await prisma.user.upsert({
    where: { email: "emeka@unity.com" },
    update: {},
    create: {
      email: "emeka@unity.com",
      passwordHash,
      fullName: "Emeka Nwosu",
      phone: "+2348062345678",
      role: "MEMBER",
      status: "ACTIVE",
      associationId: unityAssoc.id,
    },
  });

  const memberAmaka = await prisma.user.upsert({
    where: { email: "amaka@unity.com" },
    update: {},
    create: {
      email: "amaka@unity.com",
      passwordHash,
      fullName: "Amaka Bello",
      phone: "+2348073456789",
      role: "MEMBER",
      status: "ACTIVE",
      associationId: unityAssoc.id,
    },
  });

  const memberTunde = await prisma.user.upsert({
    where: { email: "tunde@unity.com" },
    update: {},
    create: {
      email: "tunde@unity.com",
      passwordHash,
      fullName: "Tunde Bakare",
      phone: "+2348084567890",
      role: "MEMBER",
      status: "SUSPENDED",
      suspensionReason: "Suspended due to unverified financial claims during October meeting",
      suspendedAt: new Date(),
      associationId: unityAssoc.id,
    },
  });

  // 4. Sample Deposits (Approved, Pending, and Rejected)
  console.log("Creating Sample Deposits...");

  // Approved deposit 1 for Chinaza (September)
  const dep1 = await prisma.paymentSubmission.create({
    data: {
      transactionRef: "TXN-202609-A1B2C3",
      associationId: unityAssoc.id,
      memberId: memberChinaza.id,
      categoryId: catMonthly.id,
      amount: 10000,
      platformFee: 0,
      totalAmount: 10000,
      paymentDate: new Date("2026-09-05"),
      paymentMethod: "BANK_TRANSFER",
      externalRef: "GTB/TRF/987123",
      status: "APPROVED",
      reviewedByUserId: unityAdmin.id,
      reviewedAt: new Date("2026-09-06"),
      reviewNotes: "Verified in association GTBank account statement.",
    },
  });

  // Approved deposit 2 for Chinaza (October)
  const dep2 = await prisma.paymentSubmission.create({
    data: {
      transactionRef: "TXN-202610-D4E5F6",
      associationId: unityAssoc.id,
      memberId: memberChinaza.id,
      categoryId: catMonthly.id,
      amount: 10000,
      platformFee: 0,
      totalAmount: 10000,
      paymentDate: new Date("2026-10-04"),
      paymentMethod: "BANK_TRANSFER",
      externalRef: "ZEN/TRF/456123",
      status: "APPROVED",
      reviewedByUserId: unityAdmin.id,
      reviewedAt: new Date("2026-10-05"),
      reviewNotes: "Confirmed and credited.",
    },
  });

  // Approved Wedding Support deposit for Chinaza
  const dep3 = await prisma.paymentSubmission.create({
    data: {
      transactionRef: "TXN-202610-G7H8I9",
      associationId: unityAssoc.id,
      memberId: memberChinaza.id,
      categoryId: catWedding.id,
      amount: 10000,
      platformFee: 0,
      totalAmount: 10000,
      paymentDate: new Date("2026-10-15"),
      paymentMethod: "BANK_TRANSFER",
      status: "APPROVED",
      reviewedByUserId: unityAdmin.id,
      reviewedAt: new Date("2026-10-16"),
      reviewNotes: "Welfare celebration contribution confirmed.",
    },
  });

  // Pending deposit for Chinaza (November)
  await prisma.paymentSubmission.create({
    data: {
      transactionRef: "TXN-202611-P1Q2R3",
      associationId: unityAssoc.id,
      memberId: memberChinaza.id,
      categoryId: catMonthly.id,
      amount: 10000,
      platformFee: 0,
      totalAmount: 10000,
      paymentDate: new Date("2026-11-10"),
      paymentMethod: "BANK_TRANSFER",
      externalRef: "FBN/TRF/789012",
      description: "November monthly contribution",
      status: "PENDING",
    },
  });

  // Rejected deposit for Chinaza (with rejection note, for testing resubmission)
  await prisma.paymentSubmission.create({
    data: {
      transactionRef: "TXN-202611-X8Y9Z0",
      associationId: unityAssoc.id,
      memberId: memberChinaza.id,
      categoryId: catMeeting.id,
      amount: 1000,
      platformFee: 0,
      totalAmount: 1000,
      paymentDate: new Date("2026-11-02"),
      paymentMethod: "USSD",
      description: "Meeting fee payment",
      status: "REJECTED",
      reviewedByUserId: unityAdmin.id,
      reviewedAt: new Date("2026-11-03"),
      reviewNotes: "Transfer receipt does not display the transaction session ID. Please re-upload full bank receipt with reference visible.",
    },
  });

  // Deposits for Emeka and Amaka
  await prisma.paymentSubmission.create({
    data: {
      transactionRef: "TXN-202610-EMK001",
      associationId: unityAssoc.id,
      memberId: memberEmeka.id,
      categoryId: catMonthly.id,
      amount: 10000,
      platformFee: 0,
      totalAmount: 10000,
      paymentDate: new Date("2026-10-06"),
      paymentMethod: "BANK_TRANSFER",
      status: "APPROVED",
      reviewedByUserId: unityAdmin.id,
      reviewedAt: new Date("2026-10-07"),
    },
  });

  await prisma.paymentSubmission.create({
    data: {
      transactionRef: "TXN-202611-AMK001",
      associationId: unityAssoc.id,
      memberId: memberAmaka.id,
      categoryId: catMonthly.id,
      amount: 10000,
      platformFee: 0,
      totalAmount: 10000,
      paymentDate: new Date("2026-11-08"),
      paymentMethod: "BANK_TRANSFER",
      status: "APPROVED",
      reviewedByUserId: unityAdmin.id,
      reviewedAt: new Date("2026-11-09"),
    },
  });

  // 5. Deductions for Unity
  console.log("Creating Sample Deductions...");
  await prisma.deduction.create({
    data: {
      reference: "DED-202610-REF001",
      associationId: unityAssoc.id,
      memberId: memberChinaza.id,
      category: "Group Expense",
      amount: 2000,
      date: new Date("2026-10-20"),
      description: "Annual association branded t-shirt disbursement share",
      deductionType: "MEMBER_BALANCE",
      recordedByUserId: unityAdmin.id,
    },
  });

  // 6. Meetings for Unity
  console.log("Creating Meetings...");
  const meeting1 = await prisma.meeting.create({
    data: {
      associationId: unityAssoc.id,
      title: "End of Year Planning & Welfare Review",
      description: "Review of 2026 welfare disbursements, election of 2027 executives, and celebration dues.",
      meetingDate: new Date("2026-12-05T14:00:00Z"),
      location: "Unity Civic Hall, Victoria Island, Lagos & Zoom",
      meetingFee: 1000,
    },
  });

  // Attendance
  await prisma.meetingAttendance.createMany({
    data: [
      { meetingId: meeting1.id, memberId: memberChinaza.id, attended: true, feePaid: true },
      { meetingId: meeting1.id, memberId: memberEmeka.id, attended: true, feePaid: true },
      { meetingId: meeting1.id, memberId: memberAmaka.id, attended: false, feePaid: false },
    ],
  });

  // 7. Announcements for Unity
  console.log("Creating Announcements...");
  await prisma.announcement.create({
    data: {
      associationId: unityAssoc.id,
      authorId: unityAdmin.id,
      title: "Upcoming General Meeting and End of Year Levies",
      content: "All members are reminded that the December general meeting will convene on December 5th. Please ensure all monthly contributions are submitted for verification before November 30th.",
      priority: "HIGH",
    },
  });

  // 8. Sample 72-Hour Invitation Link
  console.log("Creating Sample 72-Hour Invitation...");
  await prisma.invitation.create({
    data: {
      token: "sample-demo-invitation-token-2026",
      email: "newmember.invite@unity.com",
      fullName: "Kelechi Obi",
      role: "MEMBER",
      associationId: unityAssoc.id,
      invitedByUserId: unityAdmin.id,
      expiresAt: new Date(Date.now() + 72 * 60 * 60 * 1000), // 72 hours
      status: "PENDING",
    },
  });

  // 9. Association 2: Great Minds Alumni Association (Multi-Tenant Isolation Demo)
  console.log("Creating Association 2: Great Minds Alumni Association...");
  const alumniAssoc = await prisma.association.upsert({
    where: { code: "great-minds" },
    update: {},
    create: {
      name: "Great Minds Alumni Association",
      code: "great-minds",
      description: "University Alumni Community",
      currency: "NGN",
      currencySymbol: "₦",
      status: "ACTIVE",
    },
  });

  await prisma.user.upsert({
    where: { email: "admin.alumni@saas.com" },
    update: {},
    create: {
      email: "admin.alumni@saas.com",
      passwordHash,
      fullName: "Dr. Funke Akindele",
      phone: "+2348029998877",
      role: "ADMIN",
      status: "ACTIVE",
      associationId: alumniAssoc.id,
    },
  });

  console.log("✅ Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
