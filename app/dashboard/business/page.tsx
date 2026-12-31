
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import mongoose from "mongoose";

import {
  Star,
  Store,
  ArrowLeft,
  Plus,
  MapPin,
  Phone,
  Link2,
  CheckCircle2,
  Loader2,
  Pencil,
  QrCode,
  ExternalLink,
} from "lucide-react";

import { auth } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import Business from "@/lib/db/models/Business";
import { publicOrigin } from "@/lib/validation/urls";
import ReviewLink from "./ReviewLink";
import { creditCycle } from "@/lib/review/credit-cycle";
import { creditUsage } from "@/lib/review/credits";

async function MyBusinessesContent() {

  // Verify authenticated session
  const session = await auth();

  const ownerId = session?.user?.id;

  if (
    !ownerId ||
    !mongoose.isObjectIdOrHexString(ownerId)
  ) {
    redirect("/login");
  }

  await connectDB();

  // Verify active business account
  const user = await User.exists({
    _id: ownerId,
    role: "business",
    isActive: true,
  });

  if (!user) {
    redirect("/dashboard");
  }

  // Fetch only the logged-in owner's businesses
  const businesses = await Business.find({
    ownerId,
  })
    .sort({ createdAt: -1 })
    .lean();

  const now = new Date();
  const balances = await Promise.all(businesses.map(async (business) => {
    const cycle = creditCycle(business.paidFrom, business.paidUntil, now);
    return cycle ? { cycle, usage: await creditUsage(business._id, cycle.key) } : null;
  }));
  const origin = publicOrigin();
  const totalBusinesses = businesses.length;

  const activeBusinesses = businesses.filter(
    (business) => business.isActive
  ).length;

  const connectedBusinesses = businesses.filter(
    (business) => Boolean(business.googleReviewUrl)
  ).length;

  return (
    <main className="min-h-screen bg-[#0b0f1a] text-white">

      {/* Navigation Header */}

      <header className="border-b border-slate-800 bg-[#111827]">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">

          <Link
            href="/dashboard"
            className="flex items-center gap-3"
          >

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600">

              <Star size={23} fill="white" />

            </div>

            <span className="text-xl font-bold">
              Review
              <span className="text-indigo-400">
                AI
              </span>
            </span>

          </Link>

          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
          >

            <ArrowLeft size={18} />

            Dashboard

          </Link>

        </div>

      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">

        {/* Page Heading */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

          <div>

            <h1 className="text-3xl font-bold">
              My Businesses
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Manage your registered businesses.
            </p>

          </div>

          <Link
            href="/dashboard/business/new"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold transition hover:bg-indigo-500"
          >

            <Plus size={20} />

            Add Business

          </Link>

        </div>

        {/* Real Business Statistics */}

        <section className="mb-9 grid gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6">

            <Store
              size={26}
              className="mb-4 text-indigo-400"
            />

            <p className="text-sm text-slate-400">
              Total Businesses
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              {totalBusinesses}
            </h2>

          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6">

            <CheckCircle2
              size={26}
              className="mb-4 text-emerald-400"
            />

            <p className="text-sm text-slate-400">
              Active Businesses
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              {activeBusinesses}
            </h2>

          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6">

            <Link2
              size={26}
              className="mb-4 text-blue-400"
            />

            <p className="text-sm text-slate-400">
              Google Review Links Added
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              {connectedBusinesses}
            </h2>

          </div>

        </section>

        {/* Registered Businesses */}

        <h2 className="mb-5 text-xl font-semibold">
          Registered Businesses
        </h2>

        {businesses.length === 0 ? (

          /* Empty State */

          <section className="rounded-3xl border border-dashed border-slate-700 bg-[#111827] p-12 text-center">

            <Store
              size={48}
              className="mx-auto mb-5 text-indigo-400"
            />

            <h3 className="text-2xl font-bold">
              No Businesses Yet
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm text-slate-400">
              Register your first business to
              start setting up customer reviews.
            </p>

            <Link
              href="/dashboard/business/new"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-semibold transition hover:bg-indigo-500"
            >

              <Plus size={20} />

              Register Business

            </Link>

          </section>

        ) : (

          <section className="grid gap-5 lg:grid-cols-2">

            {businesses.map((business, index) => {
              const balance = balances[index];

              const location = [
                business.city,
                business.state,
                business.country,
              ]
                .filter(Boolean)
                .join(", ");

              return (

                <article
                  key={business._id.toString()}
                  className="rounded-3xl border border-slate-800 bg-[#111827] p-6 transition hover:border-slate-700"
                >

                  {/* Business Header */}

                  <div className="flex items-start gap-4">

                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600/20">

                      <Store
                        size={28}
                        className="text-indigo-400"
                      />

                    </div>

                    <div className="min-w-0 flex-1">

                      <h3 className="break-words text-xl font-bold">

                        {business.name}

                      </h3>

                      <p className="mt-1 text-sm text-indigo-400">

                        {business.category}

                      </p>

                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                        business.isActive
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-slate-700 text-slate-400"
                      }`}
                    >

                      {business.isActive
                        ? "Active"
                        : "Inactive"}

                    </span>

                  </div>

                  {business.description && (

                    <p className="mt-5 break-words text-sm leading-relaxed text-slate-400">

                      {business.description}

                    </p>

                  )}

                  <div className="my-5 border-t border-slate-800" />

                  {/* Business Details */}

                  <div className="space-y-4 text-sm">

                    <div className="flex items-start gap-3">

                      <MapPin
                        size={18}
                        className="shrink-0 text-slate-500"
                      />

                      <span className="break-words text-slate-300">

                        {location ||
                          "Location not added"}

                      </span>

                    </div>

                    <div className="flex items-center gap-3">

                      <Phone
                        size={18}
                        className="shrink-0 text-slate-500"
                      />

                      <span className="text-slate-300">

                        {business.phone ||
                          "Phone number not added"}

                      </span>

                    </div>

                    <div className="flex items-center gap-3">

                      <Link2
                        size={18}
                        className="shrink-0 text-slate-500"
                      />

                      <span
                        className={
                          business.googleReviewUrl
                            ? "text-emerald-400"
                            : "text-amber-400"
                        }
                      >

                        {business.googleReviewUrl
                          ? "Google review link added"
                          : "Google review link not connected"}

                      </span>

                    </div>

                  </div>

                  {/* Unique Identifier */}

                  <div className="my-5 rounded-xl border border-slate-800 bg-[#080e1a] p-4">

                    <p className="text-xs text-slate-500">

                      Unique Business Identifier

                    </p>

                    <p className="mt-2 break-all text-sm text-slate-300">

                      {business.slug}

                    </p>

                  </div>

                  {origin && business.isActive && <ReviewLink url={origin + "/r/" + business.slug} />}

                  <div className="my-4 rounded-xl border border-slate-700 p-4 text-sm">
                    <h3 className="font-semibold">AI credit balance</h3>
                    {balance ? <>
                      <p className="mt-2 text-2xl font-bold text-indigo-300">{Math.max(0, balance.cycle.unlocked - (balance.usage?.used || 0))}</p>
                      <p className="mt-1 text-xs text-slate-400">Available now · cycle {balance.cycle.cycle}/12 · day {balance.cycle.day}/30</p>
                      <p className="mt-2 text-xs text-slate-400">Unlocked: {balance.cycle.unlocked}/1,500 · Used or reserved: {balance.usage?.used || 0}</p>
                      <p className="mt-2 text-xs text-slate-400">Active until {business.paidUntil?.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
                    </> : <p className="mt-2 text-slate-400">AI plan inactive. Contact support to activate.</p>}
                    <p className="mt-3 text-xs text-slate-400">Lifetime AI drafts: {business.draftsGenerated || 0}</p>
                  </div>

                  {/* Business Controls */}

                  
<div className="grid grid-cols-2 gap-3">

  <Link
    href={`/dashboard/business/${business._id.toString()}/edit`}
    className="flex flex-col items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-600/10 p-4 text-indigo-400 transition hover:bg-indigo-600/20"
  >
    <Pencil size={21} />

    <span className="text-xs font-medium">
      Edit Business
    </span>
  </Link>

  {business.isActive ? (
    <>
      <Link href={"/r/" + business.slug} target="_blank"
        className="flex flex-col items-center gap-2 rounded-xl border border-slate-700 p-4 text-slate-200">
        <ExternalLink size={21} /> <span className="text-xs">Review Page</span>
      </Link>
      {origin ? (
        <a href={"/api/businesses/" + business._id.toString() + "/qr"}
          className="flex flex-col items-center gap-2 rounded-xl border border-slate-700 p-4 text-slate-200">
          <QrCode size={21} /> <span className="text-xs">Download QR (SVG)</span>
        </a>
      ) : <p className="rounded-xl border border-slate-700 p-4 text-xs text-slate-400">Configure APP_URL to enable QR downloads.</p>}
    </>
  ) : null}


</div>


                </article>

              );

            })}

          </section>

        )}

        <footer className="mt-10 text-center text-xs text-slate-600">

          Powered by ReviewAI

        </footer>

      </div>

    </main>
  );
}

function LoadingBusinesses() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0f1a] text-white">

      <div className="flex items-center gap-3">

        <Loader2
          size={25}
          className="animate-spin text-indigo-400"
        />

        <p className="text-slate-400">
          Loading your businesses...
        </p>

      </div>

    </main>
  );
}

export default function MyBusinessesPage() {
  return (
    <Suspense fallback={<LoadingBusinesses />}>
      <MyBusinessesContent />
    </Suspense>
  );
}
