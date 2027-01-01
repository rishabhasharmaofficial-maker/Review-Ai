
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

import {
  Star,
  UserPlus,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-12 text-slate-900 outline-none transition placeholder:text-slate-600 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20";

  // Handle user registration
  const handleRegister = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (loading || success) return;

    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 15) {
      setError(
        "Password must contain at least 15 characters."
      );
      return;
    }

    if (
      new TextEncoder().encode(password).length > 72
    ) {
      setError("Password must not exceed 72 UTF-8 bytes.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "/api/auth/register",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(
          data?.error || "Registration failed."
        );
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-900">

      {/* Navbar */}
      <nav className="mx-auto flex max-w-6xl items-center justify-between">

        <Link
          href="/"
          className="flex items-center gap-3"
        >
          <div className="rounded-xl bg-teal-700 p-3 text-white">
            <Star size={24} fill="white" />
          </div>

          <span className="text-2xl font-bold">
            Review
            <span className="text-teal-700">AI</span>
          </span>
        </Link>

        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-slate-600 transition hover:text-slate-900"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

      </nav>

      {/* Registration Container */}
      <div className="mx-auto mt-12 max-w-md">

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg sm:p-9">

          {/* Header */}
          <div className="mb-8 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-700 text-white">
              <UserPlus size={30} />
            </div>

            <h1 className="text-3xl font-bold tracking-tight">
              Create your account
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Start growing your business with ReviewAI.
            </p>

          </div>

          {success ? (

            /* Registration Success */
            <div
              role="status"
              className="space-y-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center"
            >

              <CheckCircle2
                size={48}
                className="mx-auto text-emerald-700"
              />

              <h2 className="text-xl font-bold text-emerald-700">
                Account created successfully!
              </h2>

              <p className="text-sm text-slate-700">
                Your ReviewAI account has been registered.
                Sign in to create your business.
              </p>

              <Link
                href="/login"
                className="block rounded-xl bg-teal-700 px-5 py-3 font-semibold hover:bg-teal-800 text-white"
              >
                Sign In
              </Link>

            </div>

          ) : (

            <form onSubmit={handleRegister}>

              <fieldset
                disabled={loading}
                className="min-w-0 space-y-5"
              >

                {/* Full Name */}
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-sm font-medium"
                  >
                    Full Name
                  </label>

                  <div className="relative">

                    <User
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
                    />

                    <input
                      id="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) =>
                        setName(e.target.value)
                      }
                      minLength={2}
                      maxLength={80}
                      required
                      className={inputClass}
                    />

                  </div>
                </div>

                {/* Email */}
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
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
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
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
                    />

                    <input
                      id="password"
                      type={
                        showPassword ? "text" : "password"
                      }
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      minLength={15}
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
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-900"
                    >
                      {showPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>

                  </div>

                  <p className="mt-2 text-xs text-slate-600">
                    Minimum 15 characters.
                    Maximum 72 UTF-8 bytes.
                  </p>

                </div>

                {/* Confirm Password */}
                <div>

                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-sm font-medium"
                  >
                    Confirm Password
                  </label>

                  <div className="relative">

                    <Lock
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600"
                    />

                    <input
                      id="confirmPassword"
                      type={
                        showConfirmPassword
                          ? "text"
                          : "password"
                      }
                      autoComplete="new-password"
                      placeholder="Confirm your password"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      required
                      className={inputClass}
                    />

                    <button
                      type="button"
                      aria-label={
                        showConfirmPassword
                          ? "Hide confirmation password"
                          : "Show confirmation password"
                      }
                      onClick={() =>
                        setShowConfirmPassword(
                          !showConfirmPassword
                        )
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-900"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>

                  </div>

                </div>

                {/* Error Message */}
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700"
                  >
                    <AlertCircle
                      size={19}
                      className="shrink-0"
                    />

                    <span>{error}</span>
                  </div>
                )}

                <p className="text-xs leading-relaxed text-slate-600">
                  By creating an account, you agree to the <Link href="/legal#terms" target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">Terms &amp; Conditions</Link> and acknowledge the <Link href="/legal#privacy" target="_blank" rel="noopener noreferrer" className="text-teal-700 underline">Privacy Policy</Link>.
                </p>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-3 rounded-xl bg-teal-700 py-4 font-semibold transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 text-white"
                >

                  {loading ? (
                    <>
                      <Loader2
                        size={20}
                        className="animate-spin"
                      />
                      Creating your account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <ArrowRight size={20} />
                    </>
                  )}

                </button>

              </fieldset>

            </form>

          )}

          {!success && (
            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-teal-700 hover:text-teal-800">Sign In</Link>
            </p>
          )}

          {/* Security Footer */}
          <div className="mt-8 flex items-center justify-center gap-2 border-t border-slate-200 pt-5 text-xs text-slate-600">

            <ShieldCheck
              size={17}
              className="text-emerald-700"
            />

            Passwords are securely hashed.

          </div>

        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          Powered by
          <span className="ml-1 font-semibold text-slate-900">
            ReviewAI
          </span>
        </p>

      </div>

    </main>
  );
}
