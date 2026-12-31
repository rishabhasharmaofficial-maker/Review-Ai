"use client";

import { useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
};
const getToken = () => window.location.hash.slice(1);
const getServerToken = () => "";

export default function ForgotPasswordPage() {
  const token = useSyncExternalStore(subscribe, getToken, getServerToken);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const reset = Boolean(token);
  const inputClass = "mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-indigo-500";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || message) return;
    setError("");
    if (reset && (password !== confirmation || password.length < 15 || new TextEncoder().encode(password).length > 72)) {
      setError("Passwords must match and contain at least 15 characters, at most 72 UTF-8 bytes.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reset ? { action: "reset", token, password } : { action: "request", email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to complete recovery.");
      setMessage(data.message);
      setPassword("");
      setConfirmation("");
      if (reset) window.history.replaceState(null, "", "/forgot-password");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to complete recovery.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0f1a] px-5 py-12 text-white">
      <section className="w-full max-w-md space-y-6 rounded-3xl border border-slate-800 bg-[#111827] p-8">
        <Link href="/" className="text-xl font-bold">Review<span className="text-indigo-400">AI</span></Link>
        <h1 className="text-3xl font-bold">{reset ? "Create a new password" : "Recover your account"}</h1>
        {message ? (
          <p role="status" className="rounded-xl border border-emerald-500/30 p-4 text-sm text-emerald-400">{message}</p>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            {reset ? (
              <>
                <label className="block text-sm">New password
                  <input type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} minLength={15} required className={inputClass} />
                </label>
                <label className="block text-sm">Confirm new password
                  <input type="password" autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} required className={inputClass} />
                </label>
                <p className="text-xs text-slate-400">Minimum 15 characters; maximum 72 UTF-8 bytes.</p>
              </>
            ) : (
              <label className="block text-sm">Registered email address
                <input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} required className={inputClass} />
                <span className="mt-2 block text-xs text-slate-400">We will send a one-time password reset link to your registered email.</span>
              </label>
            )}
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            <button disabled={loading} className="w-full rounded-xl bg-indigo-600 p-4 font-semibold hover:bg-indigo-500 disabled:opacity-50">
              {loading ? "Please wait..." : reset ? "Reset password" : "Send reset link"}
            </button>
          </form>
        )}
        {!reset && !message && (
          <div className="border-t border-slate-700 pt-4 text-sm text-slate-400">
            <h2 className="font-semibold text-white">Forgot your email address?</h2>
            <p className="mt-2">Check your saved logins or try an email address you may have used. If you cannot identify or access it, contact ReviewAI support for ownership verification. Account details will not be disclosed publicly.</p>
          </div>
        )}
        {reset && !message && <a href="/forgot-password" className="block text-sm text-indigo-400">Request another reset link</a>}
        <Link href="/login" className="block text-center text-sm font-semibold text-indigo-400 hover:text-indigo-300">Back to sign in</Link>
      </section>
    </main>
  );
}
