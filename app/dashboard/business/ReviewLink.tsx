"use client";
import { useState } from "react";

export default function ReviewLink({ url }: { url: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied.");
    } catch { setStatus("Copy the link manually."); }
  }
  return (
    <div className="my-4 space-y-2 rounded-xl border border-slate-800 p-3">
      <label className="text-xs text-slate-300">Customer review link / NFC destination
        <input readOnly value={url} className="mt-2 w-full rounded-lg bg-slate-950 p-2 text-xs" />
      </label>
      <button type="button" onClick={copy} className="rounded-lg border border-indigo-500 px-3 py-2 text-xs text-indigo-300">Copy link</button>
      <p role="status" className="text-xs text-slate-400">{status}</p>
      <p className="text-xs text-slate-400">Write this URL to a compatible NFC tag using an NFC-writing app.</p>
    </div>
  );
}
