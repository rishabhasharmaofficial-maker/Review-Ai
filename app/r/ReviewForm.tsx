
"use client";

import { useRef, useState } from "react";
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
}
export default function ReviewForm({
  businessName,
  businessSlug = "demo",
  location,
  googleReviewUrl,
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
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [savingFeedback, setSavingFeedback] = useState(false);
  const feedbackId = useRef<string | null>(null);

  async function submitFeedback() {
    if (businessSlug === "demo" || !rating || feedbackSaved || savingFeedback) return;
    setError("");
    setSavingFeedback(true);
    try {
      feedbackId.current ??= crypto.randomUUID();
      const response = await fetch("/api/review/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessSlug, eventId: feedbackId.current, kind: "feedback",
          rating, tags: selectedTags, comment: feedbackText,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) throw new Error(data?.error || "Unable to save feedback.");
      setFeedbackSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save feedback.");
    } finally {
      setSavingFeedback(false);
    }
  }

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

    if (loading || savingFeedback) return;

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

      if (googleReviewUrl) {
        trackGoogleClick();
        window.location.assign(googleReviewUrl);
        return;
      }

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

          <form onSubmit={generateReview}>

            <fieldset
              disabled={loading || savingFeedback}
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

              {businessSlug !== "demo" && (
                <section className="space-y-3 rounded-xl border border-slate-700 p-4">
                  <h2 className="font-semibold">Send feedback to the shop</h2>
                  <p className="text-xs text-slate-400">Optional. Your selected rating, experience options and comment will be visible to this shop owner. This is not a Google review. Do not include personal or sensitive information.</p>
                  {feedbackSaved ? (
                    <p role="status" className="text-sm text-emerald-400">Feedback submitted. Thank you!</p>
                  ) : (
                    <>
                      <textarea aria-label="Optional feedback for the shop" placeholder="Optional comment" maxLength={1000} rows={3}
                        value={feedbackText} onChange={e => setFeedbackText(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-sm" />
                      <button type="button" onClick={submitFeedback} disabled={!rating || savingFeedback}
                        className="w-full rounded-xl border border-indigo-500/50 px-4 py-3 text-sm font-semibold text-indigo-300 hover:bg-indigo-500/10 disabled:opacity-50">
                        {savingFeedback ? "Submitting feedback..." : "Submit Feedback to Shop"}
                      </button>
                    </>
                  )}
                </section>
              )}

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
                        {googleReviewUrl ? "Copy & Open Google Reviews" : "Copy Review"}
                      </>
                    )}

                  </button>

                  {googleReviewUrl && (
                    <p className="text-center text-xs text-slate-400">
                      Paste your draft on Google and submit it yourself.
                    </p>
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

          {googleReviewUrl && (
            <div className="px-6 pb-5 text-center">
              <a
                href={googleReviewUrl}
                onClick={trackGoogleClick}
                className="text-sm text-indigo-400 underline hover:text-indigo-300"
              >
                Write a Google review directly
              </a>
            </div>
          )}

          {/* Privacy Footer */}
          <div className="border-t border-slate-800 p-5">

            <div className="flex items-center justify-center gap-2 text-center text-xs text-slate-400">

              <ShieldCheck
                size={18}
                className="shrink-0 text-emerald-400"
              />

              Your experience. Your words. Your choice.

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
