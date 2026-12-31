
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Loader2 } from "lucide-react";

import { connectDB } from "@/lib/db/mongoose";
import Business from "@/lib/db/models/Business";
import User from "@/lib/db/models/User";

import ReviewForm from "../ReviewForm";

interface ReviewPageProps {
  params: Promise<{
    slug: string;
  }>;
}

async function BusinessReviewContent({
  params,
}: ReviewPageProps) {

  // Wait for an actual incoming request.
  await connection();

  const { slug } = await params;

  if (
    slug.length < 3 ||
    slug.length > 100 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  ) {
    notFound();
  }

  await connectDB();

  const business = await Business.findOne({
    slug,
    isActive: true,
    pendingApproval: { $ne: true },
    approvalRejected: { $ne: true },
  })
    .select("name city state country ownerId googleReviewUrl")
    .lean();

  if (!business) {
    notFound();
  }

  const owner = await User.exists({
    _id: business.ownerId,
    role: "business",
    isActive: true,
  });

  if (!owner) {
    notFound();
  }

  const location = [
    business.city,
    business.state,
    business.country,
  ]
    .filter(Boolean)
    .join(", ");

  const reviewUrl = URL.canParse(business.googleReviewUrl || "")
    ? new URL(business.googleReviewUrl)
    : null;
  const googleReviewUrl =
    reviewUrl &&
    reviewUrl.protocol === "https:" &&
    !reviewUrl.username && !reviewUrl.password && !reviewUrl.port &&
    ((reviewUrl.hostname === "g.page" && reviewUrl.pathname.endsWith("/review")) ||
      (reviewUrl.hostname === "search.google.com" &&
        reviewUrl.pathname === "/local/writereview" &&
        reviewUrl.searchParams.get("placeid")))
      ? reviewUrl.href : undefined;

  return (
    <ReviewForm
      key={slug}
      businessName={business.name}
      businessSlug={slug}
      location={location}
      googleReviewUrl={googleReviewUrl}
    />
  );
}

function LoadingReviewPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0f1a] text-white">

      <div className="flex items-center gap-3">

        <Loader2
          size={25}
          className="animate-spin text-indigo-400"
        />

        <p className="text-slate-400">
          Loading business review page...
        </p>

      </div>

    </main>
  );
}

export default function BusinessReviewPage(
  props: ReviewPageProps
) {

  return (
    <Suspense fallback={<LoadingReviewPage />}>
      <BusinessReviewContent {...props} />
    </Suspense>
  );
}
