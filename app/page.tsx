import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getSocialLinks } from "@/lib/site-settings";

import {
  Star,
  QrCode,
  Sparkles,
  BarChart3,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  Globe,
  MessageCircle,
} from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#080d19] text-white">

      {/* Navigation Bar */}
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-600 p-2.5">
            <Star className="h-6 w-6 fill-white" />
          </div>

          <span className="text-2xl font-bold">
            Review<span className="text-indigo-400">AI</span>
          </span>
        </div>

        <div className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
          <a href="#features" className="hover:text-white">
            Features
          </a>

          <a href="#how-it-works" className="hover:text-white">
            How It Works
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a href="#social" className="text-sm text-slate-300 hover:text-white">Follow us</a>
          <Link href="/dashboard" className="text-sm text-slate-300 hover:text-white">Dashboard</Link>
          <Link href="/login" className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold hover:bg-slate-800">Sign In</Link>
          <Link href="/register" className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold transition hover:bg-indigo-500">Create Account</Link>
        </div>

      </nav>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-24 text-center">

        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-sm text-indigo-300">
          <Sparkles size={16} />
          AI Powered Review Management System
        </div>

        <h1 className="text-5xl font-bold leading-tight tracking-tight md:text-7xl">
          Real Experiences.
          <br />

          <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            Meaningful Reviews.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-400">
          Make customer feedback effortless with AI-powered
          writing assistance, smart QR codes and NFC technology.
          Manage your business reputation from one powerful dashboard.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">

          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-8 py-4 font-semibold transition hover:bg-indigo-500"
          >
            Get Started
            <ArrowRight size={20} />
          </Link>
          <Link href="/r/demo" className="rounded-xl border border-slate-700 px-8 py-4 font-semibold hover:bg-slate-800">Preview Review Page</Link>

          <a
            href="#how-it-works"
            className="rounded-xl border border-slate-700 px-8 py-4 font-semibold transition hover:bg-slate-800"
          >
            How It Works
          </a>

        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-6 text-sm text-slate-400">

          <span className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-green-400" />
            Genuine Feedback
          </span>

          <span className="flex items-center gap-2">
            <QrCode size={18} className="text-green-400" />
            QR + NFC
          </span>

          <span className="flex items-center gap-2">
            <Sparkles size={18} className="text-green-400" />
            AI Powered
          </span>

        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">

        <h2 className="mb-4 text-center text-4xl font-bold">
          Everything Your Business Needs
        </h2>

        <p className="mb-12 text-center text-slate-400">
          Powerful tools to simplify customer feedback.
        </p>

        <div className="grid gap-6 md:grid-cols-3">

          {[
            {
              icon: Sparkles,
              title: "AI Review Assistant",
              description:
                "Help customers express their genuine experiences in their preferred tone and language.",
            },
            {
              icon: QrCode,
              title: "Smart QR Codes",
              description:
                "Create unique QR codes for your business and every store location.",
            },
            {
              icon: Smartphone,
              title: "NFC Technology",
              description:
                "Allow customers to access your feedback page with a simple tap.",
            },
            {
              icon: BarChart3,
              title: "Business Analytics",
              description:
                "Track scans, generated drafts, link clicks and customer engagement.",
            },
            {
              icon: Globe,
              title: "Multiple Languages",
              description:
                "Support customer feedback in English, Hindi and Hinglish.",
            },
            {
              icon: ShieldCheck,
              title: "Secure Platform",
              description:
                "Protect business information with secure authentication and privacy controls.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 transition hover:-translate-y-1 hover:border-indigo-500"
            >
              <feature.icon className="mb-5 h-10 w-10 text-indigo-400" />

              <h3 className="mb-3 text-xl font-semibold">
                {feature.title}
              </h3>

              <p className="leading-relaxed text-slate-400">
                {feature.description}
              </p>
            </div>
          ))}

        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-6 py-20"
      >

        <h2 className="mb-12 text-center text-4xl font-bold">
          How It Works
        </h2>

        <div className="grid gap-8 md:grid-cols-3">

          {[
            {
              number: "01",
              title: "Scan or Tap",
              description:
                "Customers scan your QR code or tap an NFC card.",
            },
            {
              number: "02",
              title: "Share Experience",
              description:
                "Customers provide feedback and receive optional AI writing assistance.",
            },
            {
              number: "03",
              title: "Share Your Review",
              description:
                "Customers approve their own review and can post it on Google.",
            },
          ].map((step) => (
            <div
              key={step.number}
              className="rounded-2xl border border-slate-800 p-8 text-center"
            >

              <div className="mb-5 text-5xl font-bold text-indigo-400">
                {step.number}
              </div>

              <h3 className="mb-3 text-xl font-semibold">
                {step.title}
              </h3>

              <p className="text-slate-400">
                {step.description}
              </p>

            </div>
          ))}

        </div>

      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 px-6 py-8 text-center text-sm text-slate-500">
        <div className="mb-4 flex flex-wrap justify-center gap-5">
          <Link href="/login" className="text-slate-300 hover:text-white">Sign In</Link>
          <Link href="/register" className="text-slate-300 hover:text-white">Create Account</Link>
          <Link href="/forgot-password" className="text-slate-300 hover:text-white">Forgot Password</Link>
          <Link href="/dashboard" className="text-slate-300 hover:text-white">Dashboard</Link>
        </div>
        <Suspense fallback={<p className="mb-6 text-slate-400">Follow ReviewAI · Loading social links…</p>}><SocialLinks /></Suspense>
        © ReviewAI. All rights reserved.
      </footer>

    </main>
  );
}

async function SocialLinks() {
  await connection();
  const { whatsapp, instagram } = await getSocialLinks().catch(() => ({ whatsapp: "", instagram: "" }));
  return (
    <section id="social" aria-label="Social media" className="mb-6 border-t border-slate-800 pt-5">
      <p className="mb-3 font-medium text-slate-300">Follow ReviewAI</p>
      <div className="flex flex-wrap justify-center gap-3">
        {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 px-4 py-3 text-emerald-400 hover:bg-emerald-500/10">
          <MessageCircle size={20} aria-hidden="true" /> WhatsApp Channel
        </a> : <span className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-slate-400"><MessageCircle size={20} aria-hidden="true" /> WhatsApp Channel · Coming soon</span>}
        {instagram ? <a href={instagram} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-pink-500/30 px-4 py-3 text-pink-400 hover:bg-pink-500/10">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg> Instagram
        </a> : <span className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-slate-400"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg> Instagram · Coming soon</span>}
      </div>
    </section>
  );
}
