"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";

export default function PendingNotice({ count }: { count: number }) {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !document.activeElement?.matches("input, textarea, select")) router.refresh();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [router]);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href="#pending-requests" aria-label={count + " business requests awaiting approval"}
        className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 px-4 py-2 text-sm text-amber-800">
        <Bell size={18} aria-hidden="true" /> Pending requests <span aria-live="polite" className="font-bold">{count}</span>
      </a>
      <button type="button" onClick={() => router.refresh()} className="text-xs text-slate-600 underline">Refresh</button>
    </div>
  );
}
