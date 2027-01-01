
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";

import {
  Star,
  LogIn,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

export default function LoginPage() {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-950 py-3.5 pl-11 pr-12 text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20";

  // Handle login
  const handleLogin = async (
    event: FormEvent<HTMLFormElement>
  ) => {

    event.preventDefault();

    if (loading || success) return;

    setError("");
    setLoading(true);

    try {

      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        otp,
        redirect: false,
       redirectTo: "/dashboard",
      });

      if (!result || result.error || !result.ok) {
        setError(
          "Unable to sign in. Check your email and password. Admins must enter a fresh authenticator code. Try again later if rate limited."
        );
        return;
      }

      setSuccess(true);
setPassword("");
setOtp("");

window.location.assign("/dashboard");

    } catch {
      setError(
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (

    <main className="min-h-screen bg-[#0b0f1a] px-5 py-8 text-white">

      {/* Navbar */}
      <nav className="mx-auto flex max-w-6xl items-center justify-between">

        <Link
          href="/"
          className="flex items-center gap-3"
        >
          <div className="rounded-xl bg-indigo-600 p-3">
            <Star size={24} fill="white" />
          </div>

          <span className="text-2xl font-bold">
            Review
            <span className="text-indigo-400">AI</span>
          </span>
        </Link>

        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

      </nav>

      {/* Login Container */}
      <div className="mx-auto mt-16 max-w-md">

        <div className="rounded-3xl border border-slate-800 bg-[#111827] p-6 shadow-2xl sm:p-9">

          {/* Login Header */}
          <div className="mb-8 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600">
              <LogIn size={30} />
            </div>

            <h1 className="text-3xl font-bold tracking-tight">
              Welcome Back
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Sign in to your ReviewAI account.
            </p>

          </div>

          {success ? (

            /* Successful Login */
            <div
              role="status"
              className="space-y-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center"
            >

              <CheckCircle2
                size={48}
                className="mx-auto text-emerald-400"
              />

              <h2 className="text-xl font-bold text-emerald-400">
                Login successful!
              </h2>

              <p className="text-sm text-slate-300">
                You have successfully signed in
                to your ReviewAI account.
              </p>

              <Link
                href="/dashboard"
                className="block rounded-xl bg-indigo-600 px-5 py-3 font-semibold transition hover:bg-indigo-500"
              >
                Continue to Dashboard
              </Link>

            </div>

          ) : (

            <form onSubmit={handleLogin}>

              <fieldset
                disabled={loading}
                className="min-w-0 space-y-5"
              >

                {/* Email Address */}
                <div>

                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium"
                  >
                    Email Address
                  </label>

                  <div className="relative">

                    <Mail
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      maxLength={254}
                      required
                      className={inputClass}
                    />

                  </div>

                </div>

                {/* Password */}
                <div>

                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-medium"
                  >
                    Password
                  </label>

                  <div className="relative">

                    <Lock
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      id="password"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      required
                      className={inputClass}
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>

                  </div>

                </div>

                <div>
                  <label htmlFor="otp" className="mb-2 block text-sm font-medium">Authenticator code (admins only)</label>
                  <input id="otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                    value={otp} onChange={e => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="6-digit code" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3.5 text-white" />
                  <p className="mt-2 text-xs text-slate-400">Business owners can leave this empty.</p>
                </div>

                <Link href="/forgot-password" className="block text-right text-sm font-medium text-indigo-400 hover:text-indigo-300">
                  Forgot password or email?
                </Link>

                {/* Error Message */}
                {error && (

                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400"
                  >

                    <AlertCircle
                      size={19}
                      className="shrink-0"
                    />

                    <span>{error}</span>

                  </div>

                )}

                {/* Login Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-3 rounded-xl bg-indigo-600 py-4 font-semibold transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
                >

                  {loading ? (
                    <>
                      <Loader2
                        size={20}
                        className="animate-spin"
                      />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight size={20} />
                    </>
                  )}

                </button>

              </fieldset>

            </form>

          )}

          {/* Registration Link */}
          {!success && (

            <p className="mt-7 text-center text-sm text-slate-400">

              Don&apos;t have an account?{" "}

              <Link
                href="/register"
                className="font-semibold text-indigo-400 transition hover:text-indigo-300"
              >
                Create Account
              </Link>

            </p>

          )}

          {/* Security Footer */}
          <div className="mt-8 flex items-center justify-center gap-2 border-t border-slate-800 pt-5 text-xs text-slate-400">

            <ShieldCheck
              size={17}
              className="text-emerald-400"
            />

            Secure account authentication.

          </div>

        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Powered by
          <span className="ml-1 font-semibold text-white">
            ReviewAI
          </span>
        </p>

      </div>

    </main>

  );
}
