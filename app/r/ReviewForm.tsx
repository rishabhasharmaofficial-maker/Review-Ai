
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import {
  Star,
  Store,
  Sparkles,
  ArrowLeft,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";


import { experienceTags } from "@/lib/experience-tags";

const languages = [
  "English",
  "Hindi",
  "Hinglish",
  "Punjabi",
] as const;

const tones = [
  "Friendly",
  "Professional",
  "Casual",
] as const;

const ratingLabels = [
  "Select your rating",
  "Very Poor",
  "Poor",
  "Average",
  "Good",
  "Excellent",
];

interface ReviewFormProps {
  businessName: string;
  businessSlug?: string;
  location?: string;
  googleReviewUrl?: string;
  instagramUrl?: string;
  whatsappChannelUrl?: string;
}
export default function ReviewForm({
  businessName,
  businessSlug = "demo",
  location,
  googleReviewUrl,
  instagramUrl,
  whatsappChannelUrl,
}: ReviewFormProps) {
  const [rating, setRating] = useState(0);


  const [selectedTags, setSelectedTags] =
    useState<string[]>([]);

  const [language, setLanguage] =
    useState<(typeof languages)[number]>("English");

  const [tone, setTone] =
    useState<(typeof tones)[number]>("Casual");

  const [review, setReview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [approved, setApproved] = useState(false);

  function trackGoogleClick() {
    if (businessSlug === "demo") return;
    try {
      void fetch("/api/review/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessSlug, eventId: crypto.randomUUID(), kind: "google_click" }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Analytics must never prevent access to Google.
    }
  }

  function resetDraft() {
    setReview("");
    setApproved(false);
    setCopied(false);
    setError("");
  }

  function toggleTag(tag: string) {
    resetDraft();

    setSelectedTags((previous) =>
      previous.includes(tag)
        ? previous.filter((item) => item !== tag)
        : [...previous, tag]
    );
  }

  // Generate AI review without written feedback
  async function generateReview(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    resetDraft();

    if (!rating) {
      setError("Please select your star rating.");
      return;
    }

    if (selectedTags.length === 0) {
      setError(
        "Please select at least one experience option."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "/api/review/generate",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            businessSlug,
            rating,
            tags: selectedTags,
            feedback: "",
            language,
            tone,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.review) {
        throw new Error(
          data?.error || "Unable to generate review."
        );
      }

      setReview(data.review);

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

  // Copy customer-approved review
  async function copyReview() {
    if (!approved || !review.trim()) return;

    setError("");

    try {
      await navigator.clipboard.writeText(review);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2500);

    } catch {
      setError(
        "Unable to copy. You can select and copy the draft manually."
      );
    }
  }

  return (
    <main className="min-h-screen bg-[#0b0f1a] px-4 py-8 text-white sm:py-12">

      <div className="mx-auto max-w-xl">

        <Link
          href="/"
          className="mb-7 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Home
        </Link>

        <div className="overflow-hidden rounded-3xl border border-slate-800 bg-[#111827]">

          {/* Business Header */}
          <div className="border-b border-slate-800 bg-linear-to-b from-indigo-950 to-[#111827] p-8 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600">
              <Store size={30} />
            </div>

            <h1 className="text-2xl font-bold">
  {businessName}
</h1>

{location && (
  <p className="mt-2 text-sm text-slate-400">
    {location}
  </p>
)}

            <p className="mt-3 text-sm text-slate-400">
              Share your experience in a few taps.
            </p>

            <p className="mt-2 text-xs text-indigo-400">
              No typing required
            </p>

          </div>

          {googleReviewUrl && !review && (
            <div className="space-y-3 px-6 pt-6 text-center sm:px-8">
              <a href={googleReviewUrl} onClick={trackGoogleClick}
                className="block w-full rounded-xl bg-indigo-600 px-5 py-4 text-center font-semibold text-white transition hover:bg-indigo-500">
                Write a Google Review Directly
              </a>
              <p className="text-xs text-slate-400">Or use the optional AI review writer below.</p>
            </div>
          )}

          {(instagramUrl || whatsappChannelUrl) && (
            <section aria-label="Follow this business" className="mx-6 mt-5 space-y-3 rounded-2xl border border-slate-700 bg-slate-900/60 p-4 text-center sm:mx-8">
              <h2 className="font-semibold">Stay connected with {businessName}</h2>
              <p className="text-xs text-slate-400">Follow us for updates and offers. Optional — no follow required to review.</p>
              <div className="flex flex-wrap justify-center gap-3">
                {instagramUrl && <a href={instagramUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-pink-500/40 px-4 py-3 text-sm font-semibold text-pink-400 hover:bg-pink-500/10">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg> Follow on Instagram
                </a>}
                {whatsappChannelUrl && <a href={whatsappChannelUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 px-4 py-3 text-sm font-semibold text-emerald-400 hover:bg-emerald-500/10">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.5A8.5 8.5 0 1 1 20.5 11.5Z"/><path d="M9 8c0 3 3 6 6 6l1-1-2-1-1 1c-1.5-.5-2.5-1.5-3-3l1-1-1-2Z"/></svg> Follow WhatsApp Channel
                </a>}
              </div>
            </section>
          )}

          <form onSubmit={generateReview}>

            <fieldset
              disabled={loading}
              className="min-w-0 space-y-7 p-6 sm:p-8"
            >

              {/* Star Rating */}
              <section className="text-center">

                <h2 className="mb-5 font-semibold">
                  How was your experience?
                </h2>

                <div className="flex justify-center gap-3 sm:gap-5">

                  {[1, 2, 3, 4, 5].map((star) => (

                    <button
                      key={star}
                      type="button"
                      aria-label={`${star} star rating`}
                      aria-pressed={rating === star}
                      onClick={() => {
                        setRating(star);
                        resetDraft();
                      }}
                      className="rounded-lg transition hover:scale-110 active:scale-90"
                    >

                      <Star
                        size={35}
                        className={
                          star <= rating
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-slate-600"
                        }
                      />

                    </button>

                  ))}

                </div>

                <p className="mt-4 text-sm text-yellow-400">
                  {ratingLabels[rating]}
                </p>

              </section>

              <div className="border-t border-slate-800" />

              {/* Experience Options */}
              <section>

                <h2 className="font-semibold">
                  What describes your experience?
                </h2>

                <p className="mb-4 mt-2 text-xs text-slate-400">
                  Select all options that genuinely apply.
                </p>

                <div className="flex flex-wrap gap-2">

                  {experienceTags.map((tag) => (

                    <button
                      key={tag}
                      type="button"
                      aria-pressed={selectedTags.includes(tag)}
                      onClick={() => toggleTag(tag)}
                      className={`rounded-full border px-4 py-2.5 text-xs transition sm:text-sm ${
                        selectedTags.includes(tag)
                          ? "border-indigo-500 bg-indigo-600 text-white"
                          : "border-slate-700 bg-slate-800 text-slate-300 hover:border-indigo-400"
                      }`}
                    >

                      {tag}

                    </button>

                  ))}

                </div>

                <p className="mt-3 text-xs text-slate-500">
                  {selectedTags.length} options selected
                </p>

              </section>

              {/* Language Selection */}
              <section>

                <h2 className="mb-3 font-semibold">
                  Review Language
                </h2>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">

                  {languages.map((item) => (

                    <button
                      key={item}
                      type="button"
                      aria-pressed={language === item}
                      onClick={() => {
                        setLanguage(item);
                        resetDraft();
                      }}
                      className={`rounded-xl border px-2 py-3.5 text-sm transition ${
                        language === item
                          ? "border-indigo-500 bg-indigo-600/20 text-indigo-300"
                          : "border-slate-700 bg-slate-800 text-slate-400"
                      }`}
                    >

                      {item}

                    </button>

                  ))}

                </div>

              </section>

              {/* Tone Selection */}
              <section>

                <h2 className="mb-3 font-semibold">
                  Writing Tone
                </h2>

                <div className="grid grid-cols-3 gap-2">

                  {tones.map((item) => (

                    <button
                      key={item}
                      type="button"
                      aria-pressed={tone === item}
                      onClick={() => {
                        setTone(item);
                        resetDraft();
                      }}
                      className={`rounded-xl border px-2 py-3.5 text-xs transition sm:text-sm ${
                        tone === item
                          ? "border-indigo-500 bg-indigo-600/20 text-indigo-300"
                          : "border-slate-700 bg-slate-800 text-slate-400"
                      }`}
                    >

                      {item}

                    </button>

                  ))}

                </div>

              </section>

              <p className="text-xs leading-relaxed text-slate-400">
                The optional AI writer sends your selected experience details to our AI provider to generate a draft. Avoid personal or sensitive information. Read our <Link href="/legal#privacy" target="_blank" rel="noopener noreferrer" className="text-indigo-400 underline">Privacy Policy</Link>. You can write a review directly on Google instead, when a Google link is available.
              </p>

              {/* Generate Button */}
              <button
                type="submit"
                disabled={
                  loading ||
                  rating === 0 ||
                  selectedTags.length === 0
                }
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-indigo-600 px-5 py-4 font-semibold transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >

                {loading ? (
                  <>
                    <Loader2
                      size={20}
                      className="animate-spin"
                    />
                    Preparing your review...
                  </>
                ) : (
                  <>
                    <Sparkles size={20} />
                    {review
                      ? "Regenerate My Review"
                      : "Generate My Review"}
                  </>
                )}

              </button>

              <p className="text-center text-xs leading-relaxed text-slate-500">
                AI-assisted writing based on your selected
                experience. Review and verify before sharing.
              </p>

              {/* Generated Review */}
              {review && (

                <section className="space-y-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-5">

                  <div className="flex items-center gap-2">

                    <Sparkles
                      size={22}
                      className="text-indigo-400"
                    />

                    <h2 className="font-bold">
                      Your Review Draft
                    </h2>

                  </div>

                  <p className="text-xs text-slate-400">
                    Edit only if you want to make changes.
                  </p>

                  <textarea
                    aria-label="Your generated review"
                    value={review}
                    onChange={(event) => {
                      setReview(event.target.value);
                      setApproved(false);
                      setCopied(false);
                    }}
                    rows={5}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-4 text-sm leading-relaxed outline-none focus:border-indigo-500"
                  />

                  <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-slate-300">

                    <input
                      type="checkbox"
                      checked={approved}
                      onChange={(event) => {
                        setApproved(event.target.checked);
                        setCopied(false);
                      }}
                      className="mt-1 h-4 w-4 accent-indigo-600"
                    />

                    This draft accurately reflects my
                    genuine experience.

                  </label>

                  <button
                    type="button"
                    disabled={!approved || !review.trim()}
                    onClick={copyReview}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-4 font-semibold transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >

                    {copied ? (
                      <>
                        <Check size={20} />
                        Review Copied!
                      </>
                    ) : (
                      <>
                        <Copy size={20} />
                        Copy Review
                      </>
                    )}

                  </button>

                  {googleReviewUrl && (
                    <>
                      <a href={googleReviewUrl} onClick={trackGoogleClick}
                        className="block w-full rounded-xl bg-indigo-600 px-5 py-4 text-center font-semibold text-white transition hover:bg-indigo-500">
                        Write a Google Review Directly
                      </a>
                      <p className="text-center text-xs text-slate-400">
                        Copy your approved draft, then open Google, paste it and submit your review yourself. You can also write your own review.
                      </p>
                    </>
                  )}

                </section>

              )}

              {/* Error Message */}
              {error && (

                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
                >

                  <AlertCircle
                    size={20}
                    className="shrink-0"
                  />

                  {error}

                </div>

              )}

            </fieldset>

          </form>

          {/* Privacy Footer */}
          <div className="border-t border-slate-800 p-5">

            <div className="flex items-center justify-center gap-2 text-center text-xs text-slate-400">

              <ShieldCheck
                size={18}
                className="shrink-0 text-emerald-400"
              />

              Your experience. Your words. Your choice.

            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-4 text-xs text-indigo-400">
              <Link href="/legal#privacy">Privacy</Link>
              <Link href="/legal#terms">Terms</Link>
              <Link href="/legal#support">Support</Link>
            </div>

          </div>

        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          Powered by{" "}
          <span className="font-bold text-white">
            ReviewAI
          </span>
        </p>

      </div>

    </main>
  );
}
