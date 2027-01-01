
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
  BarChart3,
  ExternalLink,
} from "lucide-react";

import { auth } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import Business from "@/lib/db/models/Business";
import BusinessQRCode from "./BusinessQRCode";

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

  const totalBusinesses = businesses.length;
  const hasPendingRequest = businesses.some((business) => business.pendingApproval === true);

  const activeBusinesses = businesses.filter(
    (business) => business.isActive && !business.pendingApproval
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
              Manage your approved businesses and pending requests.
            </p>

          </div>

          {hasPendingRequest ? <span className="rounded-xl border border-amber-500/30 px-5 py-3 text-sm text-amber-400">Request awaiting approval</span> : <Link
            href="/dashboard/business/new"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold transition hover:bg-indigo-500"
          >

            <Plus size={20} />

            Request New Business

          </Link>}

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
              Request your first business. Your review page and QR code unlock after admin approval.
            </p>

            <Link
              href="/dashboard/business/new"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 font-semibold transition hover:bg-indigo-500"
            >

              <Plus size={20} />

              Request Business

            </Link>

          </section>

        ) : (

          <section className="grid gap-5 lg:grid-cols-2">

            {businesses.map((business) => {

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
                        business.pendingApproval
                          ? "bg-amber-500/10 text-amber-400"
                          : business.isActive
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-slate-700 text-slate-400"
                      }`}
                    >

                      {business.pendingApproval ? "Pending approval" : business.approvalRejected ? "Rejected" : business.isActive ? "Active" : "Suspended"}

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

                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-slate-800 p-4">
                    <div>
                      <p className="text-xs text-slate-400">Credits remaining</p>
                      <p className="mt-1 text-xl font-bold text-emerald-400">{business.aiCreditsRemaining ?? 0}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Credits spent</p>
                      <p className="mt-1 text-xl font-bold">{business.aiCreditsUsed ?? 0}</p>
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

                  {business.pendingApproval && <p className="my-4 rounded-xl border border-amber-500/20 p-3 text-sm text-amber-400">Awaiting payment verification and admin approval. QR codes and AI reviews are locked.</p>}
                  {business.approvalRejected && <p className="my-4 rounded-xl border border-red-500/20 p-3 text-sm text-red-400">Request rejected. Contact ReviewAI or submit a new business request.</p>}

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

  <Link href={`/dashboard/business/${business._id.toString()}/edit#social-links`}
    className="flex flex-col items-center gap-2 rounded-xl border border-pink-500/30 bg-pink-600/10 p-4 text-pink-400 hover:bg-pink-600/20">
    <span className="text-xs font-medium">Social Links</span>
    <span className="text-[10px]">{business.instagramUrl || business.whatsappChannelUrl ? "Manage Instagram / WhatsApp" : "Add Instagram / WhatsApp"}</span>
  </Link>

  {business.isActive && !business.pendingApproval && (
    <>
      <Link
        href={`/r/${business.slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-col items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-600/10 p-4 text-indigo-400 transition hover:bg-indigo-600/20"
      >
        <ExternalLink size={21} />
        <span className="text-xs font-medium">Review Page</span>
      </Link>
      <BusinessQRCode slug={business.slug} />
    </>
  )}

  {!business.pendingApproval && !business.approvalRejected && (
    <Link href={`/dashboard/business/${business._id.toString()}/analytics`}
      className="flex flex-col items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-600/10 p-4 text-indigo-400 transition hover:bg-indigo-600/20">
      <BarChart3 size={21} />
      <span className="text-xs font-medium">Reviews &amp; Analytics</span>
    </Link>
  )}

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
