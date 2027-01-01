
"use client";

import { useState } from "react";
import type { FormEvent } from "react";

import Link from "next/link";

import {
  Star,
  Store,
  ArrowLeft,
  PlusCircle,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  MapPin,
  Globe,
  ArrowRight,
} from "lucide-react";

interface BusinessFormProps {
  categories: readonly string[];
}

interface CreatedBusiness {
  _id: string;
  name: string;
  slug: string;
  category: string;
}

export default function BusinessForm({
  categories,
}: BusinessFormProps) {

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [business, setBusiness] =
    useState<CreatedBusiness | null>(null);

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-600 outline-none transition focus:border-teal-600";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-700";

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    if (loading) return;

    setError("");

    const formData =
      new FormData(event.currentTarget);

    const data = {
      name: String(formData.get("name") || "").trim(),

      category: String(
        formData.get("category") || ""
      ),

      description: String(
        formData.get("description") || ""
      ).trim(),

      address: String(
        formData.get("address") || ""
      ).trim(),

      city: String(
        formData.get("city") || ""
      ).trim(),

      state: String(
        formData.get("state") || ""
      ).trim(),

      country: String(
        formData.get("country") || "India"
      ).trim(),

      phone: String(
        formData.get("phone") || ""
      ).trim(),

      website: String(
        formData.get("website") || ""
      ).trim(),

      googleReviewUrl: String(
        formData.get("googleReviewUrl") || ""
      ).trim(),
      instagramUrl: String(formData.get("instagramUrl") || "").trim(),
      whatsappChannelUrl: String(formData.get("whatsappChannelUrl") || "").trim(),
    };

    if (data.name.length < 2) {
      setError("Please enter a valid business name.");
      return;
    }

    if (!categories.includes(data.category)) {
      setError("Please select a business category.");
      return;
    }

    setLoading(true);

    try {

      const response = await fetch(
        "/api/businesses",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify(data),
        }
      );

      const result = await response
        .json()
        .catch(() => null);

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        throw new Error(
          "Your session is unavailable. Please sign in again."
        );
      }

      if (
        !response.ok ||
        !result?.success ||
        !result?.business
      ) {
        throw new Error(
          result?.error ||
          "Unable to create business."
        );
      }

      setBusiness(result.business);

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );

    } finally {

      setLoading(false);

    }
  }

  return (

    <main className="min-h-screen bg-slate-50 text-slate-900">

      {/* Navigation */}

      <header className="border-b border-slate-200 bg-white">

        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">

          <Link
            href="/dashboard"
            className="flex items-center gap-3"
          >

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-white">

              <Star
                size={23}
                fill="white"
              />

            </div>

            <span className="text-xl font-bold">
              Review
              <span className="text-teal-700">
                AI
              </span>
            </span>

          </Link>

          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-sm text-slate-600 transition hover:text-slate-900"
          >

            <ArrowLeft size={17} />

            Dashboard

          </Link>

        </div>

      </header>

      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">

        {business ? (

          /* Success Screen */

          <div className="rounded-3xl border border-emerald-500/20 bg-white p-8 text-center sm:p-12">

            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10">

              <CheckCircle2
                size={44}
                className="text-emerald-700"
              />

            </div>

            <h1 className="text-3xl font-bold">
              Business Request Submitted!
            </h1>

            <p className="mt-3 leading-relaxed text-slate-600">
              Your business request is pending admin approval. Contact ReviewAI to arrange payment and activation.
            </p>

            <div className="my-7 rounded-2xl border border-slate-300 bg-slate-50 p-5 text-left">

              <p className="text-sm text-slate-600">
                Business Name
              </p>

              <h2 className="mt-1 text-xl font-semibold">
                {business.name}
              </h2>

              <p className="mt-2 text-sm text-teal-700">
                {business.category}
              </p>

              <p className="mt-5 text-sm text-slate-600">
                Unique Business Identifier
              </p>

              <p className="mt-2 break-all text-sm text-slate-700">
                {business.slug}
              </p>

            </div>

            <p className="mb-6 text-sm text-slate-600">
              Your customer review page and QR code will unlock after approval. AI credits will be assigned separately.
            </p>

            <Link
              href="/dashboard/business"
              className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-4 font-semibold transition hover:bg-teal-800 text-white"
            >

              View My Businesses

              <ArrowRight size={20} />

            </Link>

          </div>

        ) : (

          /* Registration Form */

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">

            <div className="border-b border-slate-200 bg-linear-to-b from-teal-50 to-white p-8 text-center">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-700 text-white">

                <Store size={32} />

              </div>

              <h1 className="text-3xl font-bold">
                Request New Business
              </h1>

              <p className="mt-3 text-sm text-slate-600">
                Submit your details for approval. Paid services unlock only after admin activation.
              </p>

            </div>

            <form onSubmit={handleSubmit}>

              <fieldset
                disabled={loading}
                className="min-w-0 space-y-8 p-6 sm:p-8"
              >

                {/* Business Information */}

                <section className="space-y-5">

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
                      type="text"
                      placeholder="e.g. Sharma Fashion Store"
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
                      defaultValue=""
                      required
                      className={inputClass}
                    >

                      <option value="" disabled>
                        Select your business category
                      </option>

                      {categories.map((category) => (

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
                      rows={4}
                      maxLength={500}
                      placeholder="Tell us about your business..."
                      className={inputClass}
                    />

                  </div>

                </section>

                <div className="border-t border-slate-200" />

                {/* Business Location */}

                <section className="space-y-5">

                  <div className="flex items-center gap-3">

                    <MapPin
                      size={23}
                      className="text-teal-700"
                    />

                    <h2 className="text-lg font-semibold">
                      Business Location
                    </h2>

                  </div>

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
                      rows={3}
                      maxLength={300}
                      placeholder="Shop number, street, area..."
                      className={inputClass}
                    />

                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">

                    <div>

                      <label
                        htmlFor="city"
                        className={labelClass}
                      >
                        City
                      </label>

                      <input
                        id="city"
                        name="city"
                        maxLength={100}
                        placeholder="Enter city"
                        className={inputClass}
                      />

                    </div>

                    <div>

                      <label
                        htmlFor="state"
                        className={labelClass}
                      >
                        State
                      </label>

                      <input
                        id="state"
                        name="state"
                        maxLength={100}
                        placeholder="Enter state"
                        className={inputClass}
                      />

                    </div>

                    <div>

                      <label
                        htmlFor="country"
                        className={labelClass}
                      >
                        Country *
                      </label>

                      <input
                        id="country"
                        name="country"
                        defaultValue="India"
                        minLength={2}
                        maxLength={100}
                        required
                        className={inputClass}
                      />

                    </div>

                    <div>

                      <label
                        htmlFor="phone"
                        className={labelClass}
                      >
                        Business Phone Number
                      </label>

                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        maxLength={30}
                        placeholder="+91..."
                        className={inputClass}
                      />

                    </div>

                  </div>

                </section>

                <div className="border-t border-slate-200" />

                {/* Online Presence */}

                <section className="space-y-5">

                  <div className="flex items-center gap-3">

                    <Globe
                      size={23}
                      className="text-teal-700"
                    />

                    <h2 className="text-lg font-semibold">
                      Online Presence
                    </h2>

                  </div>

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
                      maxLength={2048}
                      placeholder="https://yourwebsite.com"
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
                      maxLength={2048}
                      placeholder="https://g.page/r/.../review"
                      className={inputClass}
                    />

                    <p className="mt-3 text-xs leading-relaxed text-slate-600">

                      Paste your Google Business Profile
                      review link. You can also leave
                      this empty during initial setup.

                    </p>

                  </div>


                  <div id="social-links" className="space-y-4">
                    <h2 className="text-lg font-semibold">Business Social Links (optional)</h2>
                    <p className="text-xs text-slate-600">Customers who scan your shop QR code can choose to follow your business on Instagram or WhatsApp. Following is never required to leave a review.</p>
                    <div>
                      <label htmlFor="instagramUrl" className={labelClass}>Instagram Profile URL</label>
                      <input id="instagramUrl" name="instagramUrl" type="url" maxLength={2048} placeholder="https://www.instagram.com/yourshop/" className={inputClass} />
                    </div>
                    <div>
                      <label htmlFor="whatsappChannelUrl" className={labelClass}>WhatsApp Channel URL</label>
                      <input id="whatsappChannelUrl" name="whatsappChannelUrl" type="url" maxLength={2048} placeholder="https://whatsapp.com/channel/..." className={inputClass} />
                    </div>
                  </div>

                </section>

                {error && (

                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700"
                  >

                    <AlertCircle
                      size={20}
                      className="shrink-0"
                    />

                    {error}

                  </div>

                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-3 rounded-xl bg-teal-700 px-5 py-4 font-semibold transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 text-white"
                >

                  {loading ? (

                    <>

                      <Loader2
                        size={21}
                        className="animate-spin"
                      />

                      Submitting your request...

                    </>

                  ) : (

                    <>

                      <PlusCircle size={21} />

                      Submit Business Request

                    </>

                  )}

                </button>

              </fieldset>

            </form>

            <footer className="border-t border-slate-200 p-5">

              <div className="flex items-center justify-center gap-2 text-center text-xs text-slate-600">

                <ShieldCheck
                  size={18}
                  className="shrink-0 text-emerald-700"
                />

                Your business profile is connected
                to your account.

              </div>

            </footer>

          </div>

        )}

        <p className="mt-6 text-center text-sm text-slate-600">

          Powered by{" "}

          <span className="font-semibold text-slate-700">
            ReviewAI
          </span>

        </p>

      </div>

    </main>

  );
}
