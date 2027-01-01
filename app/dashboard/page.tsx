
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import mongoose from "mongoose";

import { auth, signOut } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import Business from "@/lib/db/models/Business";
import AIUsage from "@/lib/db/models/AIUsage";

import {
  Star,
  LayoutDashboard,
  Store,
  QrCode,
  BarChart3,
  Settings,
  LogOut,
  Users,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Loader2,
  UserCircle,
  Smartphone,
} from "lucide-react";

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

  if (user?.isActive && user.role === "admin") redirect("/admin");

  // Verify account status and permissions
  if (
    !user ||
    !user.isActive ||
    user.role !== "business"
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-slate-900">

        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center">

          <ShieldCheck
            size={40}
            className="mx-auto mb-4 text-red-700"
          />

          <h1 className="text-2xl font-bold">
            Access unavailable
          </h1>

          <p className="mt-3 text-slate-600">
            Your account does not have access to
            the business dashboard.
          </p>

          <form action={logout}>
            <button className="mt-6 rounded-xl bg-teal-700 px-6 py-3 text-white">
              Sign Out
            </button>
          </form>

        </div>

      </main>
    );
  }

  const businesses = await Business.find({ ownerId: session.user.id })
    .select("slug isActive pendingApproval aiCreditsRemaining aiCreditsUsed").lean();
  const drafts = await AIUsage.countDocuments({
    businessSlug: { $in: businesses.map((business) => business.slug) },
    status: "completed", draftGenerated: true,
  });
  const statistics = [
    { title: "Active Businesses", value: businesses.filter((business) => business.isActive && !business.pendingApproval).length, icon: Users, color: "text-teal-700", background: "bg-teal-50" },
    { title: "AI Reviews Generated", value: drafts, icon: Sparkles, color: "text-blue-700", background: "bg-blue-500/10" },
    { title: "AI Credits Remaining", value: businesses.reduce((sum, business) => sum + (business.aiCreditsRemaining ?? 0), 0), icon: QrCode, color: "text-emerald-700", background: "bg-emerald-500/10" },
    { title: "AI Credits Spent", value: businesses.reduce((sum, business) => sum + (business.aiCreditsUsed ?? 0), 0), icon: BarChart3, color: "text-blue-700", background: "bg-blue-500/10" },
  ];

  return (

    <main className="min-h-screen bg-slate-50 text-slate-900">

      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-5 lg:flex">

          {/* Logo */}
          <Link
            href="/"
            className="mb-12 flex items-center gap-3"
          >

            <div className="rounded-xl bg-teal-700 p-3 text-white">
              <Star size={23} fill="white" />
            </div>

            <span className="text-2xl font-bold">
              Review
              <span className="text-teal-700">
                AI
              </span>
            </span>

          </Link>

          <p className="mb-4 text-xs font-semibold tracking-wider text-slate-600">
            WORKSPACE
          </p>

          {/* Navigation */}
          
<nav className="space-y-2">

  <Link
    href="/dashboard"
    className="flex items-center gap-3 rounded-xl bg-teal-100 px-4 py-3 text-sm font-medium text-teal-800"
  >
    <LayoutDashboard size={20} />
    Overview
  </Link>

  <Link
    href="/dashboard/business"
    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
  >
    <Store size={20} />
    My Business
  </Link>

  <Link href="/dashboard/business" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-600 hover:bg-slate-100">
    <QrCode size={20} />
    QR Codes
  </Link>

  <Link href="/dashboard/business" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900">
    <BarChart3 size={20} />
    Reviews &amp; Analytics
  </Link>

  <div className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-600">
    <Settings size={20} />
    Settings
    <span className="ml-auto text-xs">Soon</span>
  </div>

</nav>


          {/* Sidebar Footer */}
          <div className="mt-auto border-t border-slate-200 pt-6">

            <div className="mb-5 flex items-center gap-3">

              <UserCircle
                size={38}
                className="shrink-0 text-teal-700"
              />

              <div className="min-w-0">

                <p className="truncate text-sm font-semibold">
                  {user.name}
                </p>

                <p className="truncate text-xs text-slate-600">
                  Business Owner
                </p>

              </div>

            </div>

            <form action={logout}>

              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-700 transition hover:bg-red-500/10"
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
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 sm:px-8">

            <div>

              <Link href="/" className="mb-2 inline-block text-xs text-teal-700 hover:text-teal-800 lg:hidden">← Home</Link>
              <h2 className="text-xl font-bold">
                Dashboard
              </h2>

              <p className="mt-1 text-xs text-slate-600">
                Manage your business reputation
              </p>

            </div>

            <div className="flex items-center gap-3">

              <span className="hidden rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-700 sm:inline-flex">
                Account Active
              </span>

              <form action={logout}>

                <button
                  type="submit"
                  aria-label="Sign out"
                  className="rounded-xl border border-slate-300 p-3 text-slate-600 hover:text-red-700"
                >
                  <LogOut size={19} />
                </button>

              </form>

            </div>

          </header>

          {/* Dashboard Body */}
          <div className="mx-auto max-w-7xl space-y-8 p-5 sm:p-8">

            {/* Welcome Section */}
            <section className="rounded-3xl border border-teal-200 bg-linear-to-br from-teal-50 to-white p-7 sm:p-9">

              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-4 py-2 text-xs text-teal-800">

                <Sparkles size={15} />
                Welcome to ReviewAI

              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">

                Welcome, {user.name}

              </h1>

              <p className="mt-4 max-w-2xl leading-relaxed text-slate-600">

                Your business reputation workspace
                is ready. Set up your business to
                start managing genuine customer
                feedback with QR codes, NFC and
                AI-powered writing assistance.

              </p>

              <Link
                href="/dashboard/business"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold hover:bg-teal-800 text-white"
              >

                Open My Businesses
                <ArrowUpRight size={17} />

              </Link>

            </section>

            {/* Statistics */}
            <section>

              <h2 className="mb-5 text-xl font-bold">
                Business Overview
              </h2>

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

                {statistics.map((stat) => {

                  const Icon = stat.icon;

                  return (

                    <div
                      key={stat.title}
                      className="rounded-2xl border border-slate-200 bg-white p-5"
                    >

                      <div
                        className={`mb-5 inline-flex rounded-xl p-3 ${stat.background} ${stat.color}`}
                      >

                        <Icon size={23} />

                      </div>

                      <p className="text-sm text-slate-600">
                        {stat.title}
                      </p>

                      <p className="mt-2 text-3xl font-bold">
                        {stat.value}
                      </p>

                      <p className="mt-3 text-xs text-slate-600">
                        Recorded in ReviewAI
                      </p>

                    </div>

                  );
                })}

              </div>

            </section>

            {/* Business Setup */}
            <section className="grid gap-6 xl:grid-cols-2">

              <div className="rounded-2xl border border-slate-200 bg-white p-6">

                <Store
                  size={30}
                  className="mb-5 text-teal-700"
                />

                <h2 className="text-xl font-bold">
                  Set Up Your Business
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">

                  Add your business information,
                  Google review link and store
                  locations to get started.

                </p>

                <div className="mt-5 text-sm text-slate-600">

                  <Link
  href="/dashboard/business"
  className="inline-flex items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
>
  Manage My Businesses
</Link>

                </div>

              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">

                <Smartphone
                  size={30}
                  className="mb-5 text-blue-700"
                />

                <h2 className="text-xl font-bold">
                  QR Codes
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">

                  Create unique customer feedback
                  links for your business locations.

                </p>

                <div className="mt-5 rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-600">

                  <Link href="/dashboard/business" className="text-teal-700 underline">Manage QR codes</Link>

                </div>

              </div>

            </section>

            {/* Real Account Details */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">

              <div className="mb-6 flex items-center gap-3">

                <ShieldCheck
                  size={24}
                  className="text-emerald-700"
                />

                <h2 className="text-xl font-bold">
                  Your Account
                </h2>

              </div>

              <div className="grid gap-5 sm:grid-cols-2">

                <div>

                  <p className="text-sm text-slate-600">
                    Full Name
                  </p>

                  <p className="mt-2 font-medium">
                    {user.name}
                  </p>

                </div>

                <div>

                  <p className="text-sm text-slate-600">
                    Email Address
                  </p>

                  <p className="mt-2 break-all font-medium">
                    {user.email}
                  </p>

                </div>

                <div>

                  <p className="text-sm text-slate-600">
                    Account Role
                  </p>

                  <p className="mt-2 font-medium text-teal-700">
                    Business Owner
                  </p>

                </div>

                <div>

                  <p className="text-sm text-slate-600">
                    Account Status
                  </p>

                  <p className="mt-2 font-medium text-emerald-700">
                    Active
                  </p>

                </div>

              </div>

            </section>

            <footer className="pb-4 text-center text-xs text-slate-600">
              ReviewAI — AI Powered Review Management
              <div className="mt-3 flex flex-wrap justify-center gap-4 text-teal-700">
                <Link href="/legal#privacy">Privacy Policy</Link>
                <Link href="/legal#support">Contact &amp; Support</Link>
                <Link href="/legal#deletion">Account &amp; Data Deletion</Link>
              </div>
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

    <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">

      <div className="text-center">

        <Loader2
          size={36}
          className="mx-auto mb-4 animate-spin text-teal-700"
        />

        <p className="text-sm text-slate-600">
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
