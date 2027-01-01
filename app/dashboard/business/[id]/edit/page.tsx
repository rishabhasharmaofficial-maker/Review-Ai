
import { Suspense } from "react";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { z } from "zod";
import { socialLink } from "@/lib/social-link";

import {
  Star,
  Store,
  ArrowLeft,
  Pencil,
  Save,
  Loader2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

import { auth } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";

import Business, {
  BUSINESS_CATEGORIES,
} from "@/lib/db/models/Business";


// Validate website URL
function isValidWebsite(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);

    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}


// Validate Google review URL
function isValidGoogleReviewUrl(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port
    ) {
      return false;
    }

    if (
      url.hostname === "g.page" &&
      url.pathname.endsWith("/review")
    ) {
      return true;
    }

    if (
      url.hostname === "search.google.com" &&
      url.pathname === "/local/writereview" &&
      url.searchParams.get("placeid")
    ) {
      return true;
    }

    return false;

  } catch {
    return false;
  }
}


// Validate editable business fields
const updateSchema = z.object({

  name: z.string().trim().min(2).max(100),

  category: z.enum(BUSINESS_CATEGORIES),

  description: z.string().trim().max(500),

  address: z.string().trim().max(300),

  city: z.string().trim().max(100),

  state: z.string().trim().max(100),

  country: z.string().trim().min(2).max(100),

  phone: z.string().trim().max(30),

  website: z.string()
    .trim()
    .max(2048)
    .refine(isValidWebsite),

  googleReviewUrl: z.string()
    .trim()
    .max(2048)
    .refine(isValidGoogleReviewUrl),

  instagramUrl: z.string().trim().max(2048)
    .refine(value => !value || Boolean(socialLink(value, "instagram")), { message: "Enter a valid Instagram profile URL." })
    .transform(value => socialLink(value, "instagram") ?? ""),
  whatsappChannelUrl: z.string().trim().max(2048)
    .refine(value => !value || Boolean(socialLink(value, "whatsapp")), { message: "Enter a valid WhatsApp channel URL." })
    .transform(value => socialLink(value, "whatsapp") ?? ""),

});


// Verify authenticated business owner
async function getOwnerId() {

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

  return ownerId;
}


// Secure server-side business update
async function updateBusiness(
  id: string,
  formData: FormData
) {

  "use server";

  const ownerId = await getOwnerId();

  if (
    typeof id !== "string" ||
    !mongoose.isObjectIdOrHexString(id)
  ) {
    notFound();
  }

  const editUrl =
    `/dashboard/business/${id}/edit`;

  if (process.env.NODE_ENV !== "development" && process.env.REVIEWAI_ENABLE_PRODUCTION_ACCESS !== "true") {
    redirect(`${editUrl}?error=disabled`);
  }

  const validation = updateSchema.safeParse({

    name: formData.get("name"),

    category: formData.get("category"),

    description: formData.get("description"),

    address: formData.get("address"),

    city: formData.get("city"),

    state: formData.get("state"),

    country: formData.get("country"),

    phone: formData.get("phone"),

    website: formData.get("website"),

    googleReviewUrl: formData.get("googleReviewUrl"),
    instagramUrl: formData.get("instagramUrl") ?? "",
    whatsappChannelUrl: formData.get("whatsappChannelUrl") ?? "",

  });

  if (!validation.success) {

    const field =
      validation.error.issues[0]?.path[0];

    if (field === "googleReviewUrl") {
      redirect(`${editUrl}?error=google-link`);
    }

    if (field === "instagramUrl" || field === "whatsappChannelUrl") {
      redirect(`${editUrl}?error=social-link#social-links`);
    }

    if (field === "website") {
      redirect(`${editUrl}?error=website`);
    }

    redirect(`${editUrl}?error=invalid`);
  }

  let matchedCount = 0;

  try {

    // Update only the authenticated owner's business.
    const result = await Business.updateOne(

      {
        _id: id,
        ownerId,
      },

      {
        $set: validation.data,
      },

      {
        runValidators: true,
      }

    );

    matchedCount = result.matchedCount;

  } catch {

    console.error("Business update failed.");

    redirect(`${editUrl}?error=save`);

  }

  if (matchedCount === 0) {
    notFound();
  }

  // Refresh dashboard data
  revalidatePath("/dashboard/business");
  revalidatePath("/dashboard");

  redirect("/dashboard/business");

}


// Page props
interface EditPageProps {

  params: Promise<{
    id: string;
  }>;

  searchParams: Promise<{
    error?: string | string[];
  }>;

}


// Protected edit page
async function EditBusinessContent({
  params,
  searchParams,
}: EditPageProps) {

  const { id } = await params;

  const { error } = await searchParams;

  const ownerId = await getOwnerId();

  if (!mongoose.isObjectIdOrHexString(id)) {
    notFound();
  }

  // Fetch only a business owned by this user
  const business = await Business.findOne({
    _id: id,
    ownerId,
  }).lean();

  if (!business) {
    notFound();
  }

  const saveBusiness =
    updateBusiness.bind(null, id);

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition focus:border-teal-600";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-700";

  let errorMessage = "";

  switch (error) {

    case "google-link":
      errorMessage =
        "Enter a valid Google review link.";
      break;

    case "social-link":
      errorMessage = "Enter a valid HTTPS Instagram profile or WhatsApp channel URL.";
      break;

    case "website":
      errorMessage =
        "Enter a valid website URL.";
      break;

    case "invalid":
      errorMessage =
        "Please check your business information.";
      break;

    case "disabled":
      errorMessage =
        "Business editing is currently unavailable.";
      break;

    case "save":
      errorMessage =
        "Unable to save changes. Please try again.";
      break;

  }

  return (

    <main className="min-h-screen bg-slate-50 text-slate-900">

      {/* Header */}

      <header className="border-b border-slate-200 bg-white">

        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">

          <Link
            href="/dashboard"
            className="flex items-center gap-3"
          >

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white">

              <Star size={23} fill="white" />

            </div>

            <span className="text-xl font-bold">

              Review
              <span className="text-teal-700">
                AI
              </span>

            </span>

          </Link>

          <Link
            href="/dashboard/business"
            className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
          >

            <ArrowLeft size={18} />

            My Businesses

          </Link>

        </div>

      </header>


      <div className="mx-auto max-w-3xl px-4 py-10">

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">

          {/* Page Heading */}

          <div className="border-b border-slate-200 bg-linear-to-b from-teal-50 to-white p-8 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-700 text-white">

              <Pencil size={30} />

            </div>

            <h1 className="text-3xl font-bold">

              Edit Business Profile

            </h1>

            <p className="mt-3 text-sm text-slate-600">

              Update your business information.

            </p>

          </div>


          <form
            action={saveBusiness}
            className="space-y-7 p-6 sm:p-8"
          >

            {/* Business Information */}

            <div className="flex items-center gap-3">

              <Store
                size={23}
                className="text-teal-700"
              />

              <h2 className="text-lg font-semibold">

                Business Information

              </h2>

            </div>


            <div>

              <label
                htmlFor="name"
                className={labelClass}
              >

                Business Name *

              </label>

              <input
                id="name"
                name="name"
                defaultValue={business.name}
                minLength={2}
                maxLength={100}
                required
                className={inputClass}
              />

            </div>


            <div>

              <label
                htmlFor="category"
                className={labelClass}
              >

                Business Category *

              </label>

              <select
                id="category"
                name="category"
                defaultValue={business.category}
                required
                className={inputClass}
              >

                {BUSINESS_CATEGORIES.map((category) => (

                  <option
                    key={category}
                    value={category}
                  >

                    {category}

                  </option>

                ))}

              </select>

            </div>


            <div>

              <label
                htmlFor="description"
                className={labelClass}
              >

                Business Description

              </label>

              <textarea
                id="description"
                name="description"
                defaultValue={business.description}
                rows={4}
                maxLength={500}
                className={inputClass}
              />

            </div>


            <div className="border-t border-slate-200" />


            {/* Location Information */}

            <h2 className="text-lg font-semibold">

              Business Location

            </h2>

            <div>

              <label
                htmlFor="address"
                className={labelClass}
              >

                Business Address

              </label>

              <textarea
                id="address"
                name="address"
                defaultValue={business.address}
                rows={3}
                maxLength={300}
                className={inputClass}
              />

            </div>


            <div className="grid gap-5 sm:grid-cols-2">

              {[
                {
                  name: "city",
                  label: "City",
                  value: business.city,
                  maxLength: 100,
                },
                {
                  name: "state",
                  label: "State",
                  value: business.state,
                  maxLength: 100,
                },
                {
                  name: "country",
                  label: "Country *",
                  value: business.country,
                  maxLength: 100,
                },
                {
                  name: "phone",
                  label: "Business Phone Number",
                  value: business.phone,
                  maxLength: 30,
                },
              ].map((field) => (

                <div key={field.name}>

                  <label
                    htmlFor={field.name}
                    className={labelClass}
                  >

                    {field.label}

                  </label>

                  <input
                    id={field.name}
                    name={field.name}
                    type={
                      field.name === "phone"
                        ? "tel"
                        : "text"
                    }
                    defaultValue={field.value}
                    maxLength={field.maxLength}
                    required={field.name === "country"}
                    minLength={
                      field.name === "country"
                        ? 2
                        : undefined
                    }
                    className={inputClass}
                  />

                </div>

              ))}

            </div>


            <div className="border-t border-slate-200" />


            {/* Online Presence */}

            <h2 className="text-lg font-semibold">

              Online Presence

            </h2>


            <div>

              <label
                htmlFor="website"
                className={labelClass}
              >

                Business Website

              </label>

              <input
                id="website"
                name="website"
                type="url"
                defaultValue={business.website}
                placeholder="https://yourwebsite.com"
                maxLength={2048}
                className={inputClass}
              />

            </div>


            <div>

              <label
                htmlFor="googleReviewUrl"
                className={labelClass}
              >

                Google Review Link

              </label>

              <input
                id="googleReviewUrl"
                name="googleReviewUrl"
                type="url"
                defaultValue={business.googleReviewUrl}
                placeholder="https://g.page/r/.../review"
                maxLength={2048}
                className={inputClass}
              />

              <p className="mt-2 text-xs leading-relaxed text-slate-600">

                Add your official Google Business
                Profile review link. You may leave
                this field empty for now.

              </p>

            </div>



            <div id="social-links" className="space-y-4">
              <h2 className="text-lg font-semibold">Business Social Links (optional)</h2>
              <p className="text-xs text-slate-600">Customers who scan your shop QR code can choose to follow your business on Instagram or WhatsApp. Following is never required to leave a review.</p>
              <div>
                <label htmlFor="instagramUrl" className={labelClass}>Instagram Profile URL</label>
                <input id="instagramUrl" name="instagramUrl" type="url" maxLength={2048} defaultValue={business.instagramUrl ?? ""} placeholder="https://www.instagram.com/yourshop/" className={inputClass} />
              </div>
              <div>
                <label htmlFor="whatsappChannelUrl" className={labelClass}>WhatsApp Channel URL</label>
                <input id="whatsappChannelUrl" name="whatsappChannelUrl" type="url" maxLength={2048} defaultValue={business.whatsappChannelUrl ?? ""} placeholder="https://whatsapp.com/channel/..." className={inputClass} />
              </div>
            </div>

            {/* Permanent Business Identifier */}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">

              <p className="text-xs text-slate-600">

                Unique Business Identifier

              </p>

              <p className="mt-2 break-all text-sm text-slate-700">

                {business.slug}

              </p>

              <p className="mt-2 text-xs text-slate-600">

                This identifier cannot be changed.

              </p>

            </div>


            {/* Error Message */}

            {errorMessage && (

              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700"
              >

                <AlertCircle
                  size={20}
                  className="shrink-0"
                />

                {errorMessage}

              </div>

            )}


            {/* Save Button */}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-teal-700 px-5 py-4 font-semibold transition hover:bg-teal-800 text-white"
            >

              <Save size={21} />

              Save Changes

            </button>


            <Link
              href="/dashboard/business"
              className="flex w-full items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm text-slate-600 transition hover:bg-slate-100"
            >

              Cancel

            </Link>


            <div className="flex items-center justify-center gap-2 text-center text-xs text-slate-600">

              <ShieldCheck
                size={18}
                className="text-emerald-700"
              />

              Your business identifier remains unchanged.

            </div>

          </form>

        </div>

      </div>

    </main>

  );
}


// Loading Screen
function LoadingEditPage() {

  return (

    <main className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">

      <div className="flex items-center gap-3">

        <Loader2
          size={25}
          className="animate-spin text-teal-700"
        />

        <p className="text-slate-600">

          Loading business information...

        </p>

      </div>

    </main>

  );
}


// Main Page
export default function EditBusinessPage(
  props: EditPageProps
) {

  return (

    <Suspense fallback={<LoadingEditPage />}>

      <EditBusinessContent {...props} />

    </Suspense>

  );
}
