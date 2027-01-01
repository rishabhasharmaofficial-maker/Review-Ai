
import { Suspense } from "react";
import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { Loader2 } from "lucide-react";

import { auth } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";

import Business, {
  BUSINESS_CATEGORIES,
} from "@/lib/db/models/Business";

import BusinessForm from "./BusinessForm";

async function ProtectedBusinessPage() {
  const session = await auth();

  const ownerId = session?.user?.id;

  if (
    !ownerId ||
    !mongoose.isObjectIdOrHexString(ownerId)
  ) {
    redirect("/login");
  }

  await connectDB();

  const user = await User.exists({
    _id: ownerId,
    role: "business",
    isActive: true,
  });

  if (!user) {
    redirect("/dashboard");
  }

  if (await Business.exists({ ownerId, pendingApproval: true })) {
    redirect("/dashboard/business");
  }

  return (
    <BusinessForm
      categories={BUSINESS_CATEGORIES}
    />
  );
}

function LoadingPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">

      <div className="flex items-center gap-3">

        <Loader2
          size={25}
          className="animate-spin text-teal-700"
        />

        <p className="text-slate-600">
          Loading business setup...
        </p>

      </div>

    </main>
  );
}

export default function NewBusinessPage() {
  return (
    <Suspense fallback={<LoadingPage />}>
      <ProtectedBusinessPage />
    </Suspense>
  );
}
