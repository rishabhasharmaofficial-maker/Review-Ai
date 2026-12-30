"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";

type Action = "verify" | "reset" | "forgot" | "resend";
const titles = { verify: "Verify your email", reset: "Choose a new password", forgot: "Reset your password", resend: "Resend verification email" };
export default function AccountForm({ action, token }: { action: Action; token: string }) {
  const [status, setStatus] = useState(""), [error, setError] = useState(""), [loading, setLoading] = useState(false);
  const usesEmail = action === "forgot" || action === "resend";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || status) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    if (action === "reset" && (password !== form.get("confirm") || new TextEncoder().encode(password).length > 72)) {
      setError("Passwords must match and contain no more than 72 UTF-8 bytes."); return;
    }
    setLoading(true);
    try {
      const body = usesEmail ? { action, email: form.get("email") } : action === "reset" ? { action, token, password } : { action, token };
      const response = await fetch("/api/auth/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || "Unable to complete request.");
      setStatus(result?.message || "Done.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to complete request."); }
    finally { setLoading(false); }
  }
  const field = "mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white";
  return <main className="mx-auto flex min-h-screen max-w-lg items-center px-5">
    <section className="w-full space-y-6 rounded-2xl border border-slate-700 bg-slate-900 p-6">
      <h1 className="text-2xl font-bold">{titles[action]}</h1>
      {!usesEmail && !/^[a-f0-9]{64}$/.test(token) ? <p role="alert" className="text-red-400">Invalid link. Request a new email.</p>
        : status ? <p role="status" className="text-emerald-300">{status}</p> : <form onSubmit={submit} className="space-y-4">
          {usesEmail && <label className="block text-sm">Email address<input name="email" type="email" autoComplete="email" required maxLength={254} className={field}/></label>}
          {action === "reset" && <>
            <label className="block text-sm">New password (15+ characters)<input name="password" type="password" autoComplete="new-password" minLength={15} required className={field}/></label>
            <label className="block text-sm">Confirm password<input name="confirm" type="password" autoComplete="new-password" minLength={15} required className={field}/></label>
          </>}
          {action === "verify" && <p className="text-slate-300">Confirm your email address.</p>}
          {error && <p role="alert" className="text-red-400">{error}</p>}
          <button disabled={loading} className="w-full rounded-xl bg-indigo-600 p-3 font-semibold disabled:opacity-50">{loading ? "Processing..." : usesEmail ? "Send email" : action === "verify" ? "Verify email" : "Change password"}</button>
        </form>}
      <div className="flex flex-wrap gap-4 text-sm text-indigo-300">
        <Link href="/login">Sign in</Link><Link href="/account/resend">Resend verification</Link><Link href="/account/forgot">Forgot password?</Link>
      </div>
    </section>
  </main>;
}
