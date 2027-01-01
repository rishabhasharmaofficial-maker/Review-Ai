import Link from "next/link";

import {
  Star,
  QrCode,
  Sparkles,
  BarChart3,
  ArrowRight,
  ShieldCheck,
  Smartphone,
  Globe,
} from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">

      {/* Navigation Bar */}
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-teal-700 p-2.5 text-white">
            <Star className="h-6 w-6 fill-white" />
          </div>

          <span className="text-2xl font-bold">
            Review<span className="text-teal-700">AI</span>
          </span>
        </div>

        <div className="hidden items-center gap-8 text-sm text-slate-700 md:flex">
          <a href="#features" className="hover:text-slate-900">
            Features
          </a>

          <a href="#how-it-works" className="hover:text-slate-900">
            How It Works
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/dashboard" className="text-sm text-slate-700 hover:text-slate-900">Dashboard</Link>
          <Link href="/login" className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold hover:bg-slate-100">Sign In</Link>
          <Link href="/register" className="rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold transition hover:bg-teal-800 text-white">Create Account</Link>
        </div>

      </nav>

      {/* Hero Section */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 pt-16 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">

        <div>
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-4 py-2 text-sm text-teal-800">
          <Sparkles size={16} />
          AI Powered Review Management System
        </div>

        <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
          Real Experiences.
          <br />

          <span className="bg-gradient-to-r from-teal-700 to-teal-600 bg-clip-text text-transparent">
            Meaningful Reviews.
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
          Make customer feedback effortless with AI-powered
          writing assistance, smart QR codes and NFC technology.
          Manage your business reputation from one powerful dashboard.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">

          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-8 py-4 font-semibold transition hover:bg-teal-800 text-white"
          >
            Get Started
            <ArrowRight size={20} />
          </Link>
          <Link href="/r/demo" className="rounded-xl border border-slate-300 px-8 py-4 font-semibold hover:bg-slate-100">Preview Review Page</Link>

          <a
            href="#how-it-works"
            className="rounded-xl border border-slate-300 px-8 py-4 font-semibold transition hover:bg-slate-100"
          >
            How It Works
          </a>

        </div>

        <div className="mt-8 flex flex-wrap gap-5 text-sm text-slate-600">

          <span className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-green-700" />
            Genuine Feedback
          </span>

          <span className="flex items-center gap-2">
            <QrCode size={18} className="text-green-700" />
            QR + NFC
          </span>

          <span className="flex items-center gap-2">
            <Sparkles size={18} className="text-green-700" />
            AI Powered
          </span>

        </div>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/70 sm:p-8">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Product preview</p>
              <h2 className="mt-1 text-xl font-bold">Customer review</h2>
            </div>
            <div className="rounded-xl bg-teal-50 p-3 text-teal-700"><QrCode size={28} /></div>
          </div>
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <p className="font-semibold">How was your experience?</p>
            <div className="mt-3 flex gap-2 text-amber-500" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((star) => <Star key={star} size={23} />)}
            </div>
            <p className="mt-4 text-sm text-slate-600">Share your genuine experience in your own words.</p>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm font-medium text-teal-800">
              <Sparkles size={18} className="shrink-0" /> Optional AI writing assistance
            </div>
            <Link href="/r/demo" className="mt-5 flex items-center justify-between rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800">Explore the demo <ArrowRight size={17} /></Link>
          </div>
          <div className="mt-5 flex items-center gap-2 text-xs text-slate-600"><ShieldCheck size={17} className="text-teal-700" /> Customers choose what to share.</div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">

        <h2 className="mb-4 text-center text-4xl font-bold">
          Everything Your Business Needs
        </h2>

        <p className="mb-12 text-center text-slate-600">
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
                "Track generated drafts and Google review link clicks.",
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
              className="rounded-2xl border border-slate-200 bg-white p-8 transition hover:-translate-y-1 hover:border-teal-600"
            >
              <feature.icon className="mb-5 h-10 w-10 text-teal-700" />

              <h3 className="mb-3 text-xl font-semibold">
                {feature.title}
              </h3>

              <p className="leading-relaxed text-slate-600">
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
              className="rounded-2xl border border-slate-200 p-8 text-center"
            >

              <div className="mb-5 text-5xl font-bold text-teal-700">
                {step.number}
              </div>

              <h3 className="mb-3 text-xl font-semibold">
                {step.title}
              </h3>

              <p className="text-slate-600">
                {step.description}
              </p>

            </div>
          ))}

        </div>

      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 px-6 py-8 text-center text-sm text-slate-600">
        <div className="mb-4 flex flex-wrap justify-center gap-5">
          <Link href="/login" className="text-slate-700 hover:text-slate-900">Sign In</Link>
          <Link href="/register" className="text-slate-700 hover:text-slate-900">Create Account</Link>
          <Link href="/forgot-password" className="text-slate-700 hover:text-slate-900">Forgot Password</Link>
          <Link href="/dashboard" className="text-slate-700 hover:text-slate-900">Dashboard</Link>
        </div>
        <div className="mb-4 flex flex-wrap justify-center gap-5">
          <Link href="/legal#privacy" className="text-slate-700 hover:text-slate-900">Privacy Policy</Link>
          <Link href="/legal#terms" className="text-slate-700 hover:text-slate-900">Terms &amp; Conditions</Link>
          <Link href="/legal#support" className="text-slate-700 hover:text-slate-900">Contact &amp; Support</Link>
          <Link href="/legal#deletion" className="text-slate-700 hover:text-slate-900">Account &amp; Data Deletion</Link>
        </div>
        © ReviewAI. All rights reserved.
      </footer>

    </main>
  );
}
