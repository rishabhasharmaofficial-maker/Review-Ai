
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import mongoose from "mongoose";

import { auth, signOut } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import Business from "@/lib/db/models/Business";
import { creditCycle } from "@/lib/review/credit-cycle";

import {
  Star,
  LayoutDashboard,
  Store,
  QrCode,
  LogOut,
  Users,
  Sparkles,
  Copy,
  ArrowUpRight,
  ShieldCheck,
  Loader2,
  UserCircle,
  Smartphone,
} from "lucide-react";

// Dashboard metric cards
const statistics = [
  {
    title: "Businesses",
    icon: Users,
    color: "text-indigo-400",
    background: "bg-indigo-500/10",
  },
  {
    title: "AI Drafts Generated",
    icon: Sparkles,
    color: "text-purple-400",
    background: "bg-purple-500/10",
  },
  {
    title: "Google Links Added",
    icon: Copy,
    color: "text-emerald-400",
    background: "bg-emerald-500/10",
  },
  {
    title: "Active Businesses",
    icon: QrCode,
    color: "text-blue-400",
    background: "bg-blue-500/10",
  },
];

// Secure server-side logout
async function logout() {
  "use server";

  await signOut({
    redirectTo: "/login",
  });
}

// Protected dashboard content
async function DashboardContent() {

  // Verify authenticated session
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  if (
    !mongoose.isObjectIdOrHexString(
      session.user.id
    )
  ) {
    redirect("/login");
  }

  // Connect to MongoDB Atlas
  await connectDB();

  // Retrieve actual authenticated user
  const user = await User.findById(
    session.user.id
  )
    .select("name email role isActive")
    .lean();

  // Verify account status and permissions
  if (
    !user ||
    !user.isActive ||
    user.role !== "business"
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0b0f1a] px-6 text-white">

        <div className="max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">

          <ShieldCheck
            size={40}
            className="mx-auto mb-4 text-red-400"
          />

          <h1 className="text-2xl font-bold">
            Access unavailable
          </h1>

          <p className="mt-3 text-slate-400">
            Your account does not have access to
            the business dashboard.
          </p>

          <form action={logout}>
            <button className="mt-6 rounded-xl bg-indigo-600 px-6 py-3">
              Sign Out
            </button>
          </form>

        </div>

      </main>
    );
  }

  const businesses = await Business.find({ ownerId: session.user.id }).select("isActive googleReviewUrl draftsGenerated paidFrom paidUntil").lean();
  const values = [businesses.length, businesses.reduce((sum, item) => sum + (item.draftsGenerated || 0), 0), businesses.filter(item => Boolean(item.googleReviewUrl)).length, businesses.filter(item => item.isActive).length];
  const paid = businesses.filter(b => b.isActive && creditCycle(b.paidFrom, b.paidUntil)).length;
  const support = process.env.SUPPORT_EMAIL;
  const whatsapp = process.env.SUPPORT_WHATSAPP;
  return (

    <main className="min-h-screen bg-[#0b0f1a] text-white">

      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-[#111827] p-5 lg:flex">

          {/* Logo */}
          <Link
            href="/"
            className="mb-12 flex items-center gap-3"
          >

            <div className="rounded-xl bg-indigo-600 p-3">
              <Star size={23} fill="white" />
            </div>

            <span className="text-2xl font-bold">
              Review
              <span className="text-indigo-400">
                AI
              </span>
            </span>

          </Link>

          <p className="mb-4 text-xs font-semibold tracking-wider text-slate-500">
            WORKSPACE
          </p>

          {/* Navigation */}
          
<nav className="space-y-2">

  <Link
    href="/dashboard"
    className="flex items-center gap-3 rounded-xl bg-indigo-600/20 px-4 py-3 text-sm font-medium text-indigo-300"
  >
    <LayoutDashboard size={20} />
    Overview
  </Link>

  <Link
    href="/dashboard/business"
    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white"
  >
    <Store size={20} />
    My Business
  </Link>

  <Link href="/dashboard/business" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-300"><QrCode size={20}/> QR Codes</Link>
</nav>


          {/* Sidebar Footer */}
          <div className="mt-auto border-t border-slate-800 pt-6">

            <div className="mb-5 flex items-center gap-3">

              <UserCircle
                size={38}
                className="shrink-0 text-indigo-400"
              />

              <div className="min-w-0">

                <p className="truncate text-sm font-semibold">
                  {user.name}
                </p>

                <p className="truncate text-xs text-slate-500">
                  Business Owner
                </p>

              </div>

            </div>

            <form action={logout}>

              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
              >

                <LogOut size={19} />
                Sign Out

              </button>

            </form>

          </div>

        </aside>

        {/* Main Dashboard */}
        <div className="min-w-0 flex-1">

          {/* Top Header */}
          <header className="flex items-center justify-between border-b border-slate-800 bg-[#111827] px-5 py-5 sm:px-8">

            <div>

              <h2 className="text-xl font-bold">
                Dashboard
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Manage your business reputation
              </p>

            </div>

            <div className="flex items-center gap-3">

              <span className="hidden rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-400 sm:inline-flex">
                Account Active
              </span>

              <form action={logout}>

                <button
                  type="submit"
                  aria-label="Sign out"
                  className="rounded-xl border border-slate-700 p-3 text-slate-400 hover:text-red-400"
                >
                  <LogOut size={19} />
                </button>

              </form>

            </div>

          </header>

          {/* Dashboard Body */}
          <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8">

            {/* Welcome Section */}
            <section className="rounded-3xl border border-indigo-500/20 bg-linear-to-br from-indigo-950 to-slate-900 p-7 sm:p-9">

              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs text-indigo-300">

                <Sparkles size={15} />
                Welcome to ReviewAI

              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">

                Hello, {user.name}! 👋

              </h1>

              <p className="mt-4 max-w-2xl leading-relaxed text-slate-400">

                Your business reputation workspace
                is ready. Set up your business to
                start managing genuine customer
                feedback with QR codes, NFC and
                AI-powered writing assistance.

              </p>

              <Link
                href="/r/demo"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold hover:bg-indigo-500"
              >

                Try Review Demo
                <ArrowUpRight size={17} />

              </Link>

            </section>

            <section className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
              <h2 className="font-bold">AI access</h2>
              <p className="mt-2 text-sm text-slate-300">{paid ? paid + " business plan(s) active." : "Not activated. Contact ReviewAI to arrange paid access."}</p>
              {support && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(support) && <a className="mt-3 inline-block text-sm text-indigo-300" href={"mailto:" + support}>Contact support</a>}
              {whatsapp && /^[1-9]\d{7,14}$/.test(whatsapp) && <a className="mt-3 ml-3 inline-block text-sm text-emerald-300" href={"https://wa.me/" + whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp support</a>}
              <p className="mt-2 text-xs text-slate-400">50 new credits per day, up to 1,500 per 30-day cycle. Unused credits roll within the cycle.</p>
              <Link href="/dashboard/business" className="mt-3 inline-block text-sm text-indigo-300">View business credit balances</Link>
            </section>

            {/* Statistics */}
            <section>

              <h2 className="mb-5 text-xl font-bold">
                Business Overview
              </h2>

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

                {statistics.map((stat, index) => {

                  const Icon = stat.icon;

                  return (

                    <div
                      key={stat.title}
                      className="rounded-2xl border border-slate-800 bg-[#111827] p-5"
                    >

                      <div
                        className={`mb-5 inline-flex rounded-xl p-3 ${stat.background} ${stat.color}`}
                      >

                        <Icon size={23} />

                      </div>

                      <p className="text-sm text-slate-400">
                        {stat.title}
                      </p>

                      <p className="mt-2 text-3xl font-bold">
                        {values[index]}
                      </p>

                      <p className="mt-3 text-xs text-slate-500">
                        Actual saved totals
                      </p>

                    </div>

                  );
                })}

              </div>

            </section>

            {/* Business Setup */}
            <section className="grid gap-6 xl:grid-cols-2">

              <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6">

                <Store
                  size={30}
                  className="mb-5 text-indigo-400"
                />

                <h2 className="text-xl font-bold">
                  Set Up Your Business
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-slate-400">

                  Add your business information,
                  Google review link and store
                  locations to get started.

                </p>

                <div className="mt-5 rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm text-slate-500">

                  <Link
  href="/dashboard/business"
  className="mt-5 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
>
  Manage My Businesses
</Link>

                </div>

              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6">

                <Smartphone
                  size={30}
                  className="mb-5 text-purple-400"
                />

                <h2 className="text-xl font-bold">
                  QR Codes & NFC
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-slate-400">

                  Create unique customer feedback
                  links for your business locations.

                </p>

                <div className="mt-5 rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm text-slate-500">

                  Open My Business to download QR codes and copy NFC links.

                </div>

              </div>

            </section>

            {/* Real Account Details */}
            <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6">

              <div className="mb-6 flex items-center gap-3">

                <ShieldCheck
                  size={24}
                  className="text-emerald-400"
                />

                <h2 className="text-xl font-bold">
                  Your Account
                </h2>

              </div>

              <div className="grid gap-5 sm:grid-cols-2">

                <div>

                  <p className="text-sm text-slate-500">
                    Full Name
                  </p>

                  <p className="mt-2 font-medium">
                    {user.name}
                  </p>

                </div>

                <div>

                  <p className="text-sm text-slate-500">
                    Email Address
                  </p>

                  <p className="mt-2 break-all font-medium">
                    {user.email}
                  </p>

                </div>

                <div>

                  <p className="text-sm text-slate-500">
                    Account Role
                  </p>

                  <p className="mt-2 font-medium text-indigo-400">
                    Business Owner
                  </p>

                </div>

                <div>

                  <p className="text-sm text-slate-500">
                    Account Status
                  </p>

                  <p className="mt-2 font-medium text-emerald-400">
                    Active
                  </p>

                </div>

              </div>

            </section>

            <footer className="pb-4 text-center text-xs text-slate-600">
              ReviewAI — AI Powered Review Management
            </footer>

          </div>

        </div>

      </div>

    </main>

  );
}

// Loading screen
function DashboardLoading() {
  return (

    <main className="flex min-h-screen items-center justify-center bg-[#0b0f1a] text-white">

      <div className="text-center">

        <Loader2
          size={36}
          className="mx-auto mb-4 animate-spin text-indigo-400"
        />

        <p className="text-sm text-slate-400">
          Loading your dashboard...
        </p>

      </div>

    </main>

  );
}

// Dashboard page
export default function DashboardPage() {
  return (

    <Suspense fallback={<DashboardLoading />}>

      <DashboardContent />

    </Suspense>

  );
}
