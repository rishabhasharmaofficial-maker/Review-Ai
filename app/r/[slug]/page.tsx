
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Loader2 } from "lucide-react";

import { connectDB } from "@/lib/db/mongoose";
import Business from "@/lib/db/models/Business";
import User from "@/lib/db/models/User";

import ReviewForm from "../ReviewForm";
import { googleReviewLink } from "@/lib/google-review-link";
import { socialLink } from "@/lib/social-link";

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
    .select("name city state country ownerId googleReviewUrl instagramUrl whatsappChannelUrl")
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

  const googleReviewUrl = googleReviewLink(business.googleReviewUrl);

  return (
    <ReviewForm
      key={slug}
      businessName={business.name}
      businessSlug={slug}
      location={location}
      googleReviewUrl={googleReviewUrl}
      instagramUrl={socialLink(business.instagramUrl, "instagram")}
      whatsappChannelUrl={socialLink(business.whatsappChannelUrl, "whatsapp")}
    />
  );
}

function LoadingReviewPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">

      <div className="flex items-center gap-3">

        <Loader2
          size={25}
          className="animate-spin text-teal-700"
        />

        <p className="text-slate-600">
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
