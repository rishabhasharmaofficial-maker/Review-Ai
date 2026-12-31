import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import mongoose from "mongoose";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import Business from "@/lib/db/models/Business";
import FeedbackEvent from "@/lib/db/models/FeedbackEvent";
import AIUsage from "@/lib/db/models/AIUsage";
import FeedbackExport from "./FeedbackExport";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ days?: string }> };
type DailyGroup = { _id: { day: string; kind: string; rating: number | null }; count: number };

async function AnalyticsContent({ params, searchParams }: Props) {
  const session = await auth();
  const ownerId = session?.user?.id;
  if (!ownerId || !mongoose.isObjectIdOrHexString(ownerId)) redirect("/login");
  await connectDB();
  if (!await User.exists({ _id: ownerId, role: "business", isActive: true })) redirect("/dashboard");
  const { id } = await params;
  if (!mongoose.isObjectIdOrHexString(id)) notFound();
  const business = await Business.findOne({
    _id: id, ownerId, pendingApproval: { $ne: true }, approvalRejected: { $ne: true },
  }).select("name slug isActive").lean();
  if (!business) notFound();

  const query = await searchParams;
  const days = query.days === "7" ? 7 : query.days === "90" ? 90 : 30;
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (days - 1));
  const range = { $gte: since };
  const [groups, feedback, drafts] = await Promise.all([
    FeedbackEvent.aggregate<DailyGroup>([
      { $match: { businessSlug: business.slug, createdAt: range } },
      { $group: { _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } }, kind: "$kind", rating: "$rating" }, count: { $sum: 1 } } },
    ]),
    FeedbackEvent.find({ businessSlug: business.slug, kind: "feedback", createdAt: range })
      .sort({ createdAt: -1 }).limit(100).lean(),
    AIUsage.countDocuments({ businessSlug: business.slug, status: "completed", draftGenerated: true, createdAt: range }),
  ]);

  const ratings = [0, 0, 0, 0, 0];
  const daily = new Map<string, { feedback: number; clicks: number }>();
  let count = 0;
  let sum = 0;
  let clicks = 0;
  for (const group of groups) {
    const { day, kind, rating } = group._id;
    const row = daily.get(day) || { feedback: 0, clicks: 0 };
    if (kind === "feedback" && rating && rating >= 1 && rating <= 5 && Number.isInteger(rating)) {
      count += group.count;
      sum += rating * group.count;
      ratings[rating - 1] += group.count;
      row.feedback += group.count;
    } else if (kind === "google_click") {
      clicks += group.count;
      row.clicks += group.count;
    }
    daily.set(day, row);
  }
  const rows = feedback.map(item => ({
    date: item.createdAt.toISOString(),
    rating: item.rating ?? 0,
    tags: item.tags ?? [],
    comment: item.comment ?? "",
  }));
  const cards = [
    ["AI drafts generated", drafts],
    ["Google link clicks", clicks],
  ] as const;

  return (
    <main className="min-h-screen bg-[#0b0f1a] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link href="/dashboard/business" className="text-sm text-indigo-400">← My Businesses</Link>
        <header>
          <p className="text-sm text-indigo-400">{business.name}</p>
          <h1 className="mt-1 text-3xl font-bold">Reviews &amp; Analytics</h1>
          <p className="mt-2 text-sm text-slate-400">Customers post reviews directly on Google. AI drafts and Google-link clicks are tracked here; clicks are not confirmed reviews. Published Google reviews are not synced.</p>
          {!business.isActive && <p className="mt-2 text-sm text-amber-400">Shop suspended. Historical analytics remain available.</p>}
        </header>
        <nav aria-label="Analytics date range" className="flex flex-wrap gap-2">
          {[7, 30, 90].map(n => <Link key={n} href={`?days=${n}`} aria-current={days === n ? "page" : undefined}
            className={`rounded-xl border px-4 py-2 text-sm ${days === n ? "border-indigo-500 bg-indigo-600/20 text-indigo-300" : "border-slate-700 text-slate-400"}`}>Last {n} days</Link>)}
        </nav>
        <section className="grid grid-cols-2 gap-3">
          {cards.map(([label, value]) => <article key={label} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-xs text-slate-400">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p>
          </article>)}
        </section>
        {count > 0 && <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="font-semibold">Historical private feedback (before this feature was removed)</h2>
          <p className="text-sm text-slate-400">{count} submissions · average { (sum / count).toFixed(1) }/5. Not Google reviews.</p>
          {[5, 4, 3, 2, 1].map(r => <div key={r} className="flex items-center gap-3 text-sm">
            <span className="w-10 text-amber-400">{r} ★</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-700"><div className="h-full bg-amber-400" style={{ width: `${count ? ratings[r - 1] / count * 100 : 0}%` }} /></div>
            <span className="w-12 text-right">{ratings[r - 1]}</span>
          </div>)}
        </section>}
        <section className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="font-semibold">Daily activity (UTC)</h2>
          {daily.size ? <div className="overflow-x-auto"><table className="w-full text-left text-sm">
            <thead className="text-slate-400"><tr><th className="p-2">Date</th>{count > 0 && <th className="p-2">Historical feedback</th>}<th className="p-2">Google clicks</th></tr></thead>
            <tbody>{[...daily.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([day, item]) =>
              <tr key={day} className="border-t border-slate-800"><td className="p-2">{day}</td>{count > 0 && <td className="p-2">{item.feedback}</td>}<td className="p-2">{item.clicks}</td></tr>)}</tbody>
          </table></div> : <p className="text-sm text-slate-400">No activity in this period.</p>}
        </section>
        {rows.length > 0 && <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="text-xl font-semibold">Historical customer feedback</h2><p className="text-xs text-slate-400">Showing {rows.length} of {count} submissions in this period (latest 100 maximum).</p></div>
            <FeedbackExport rows={rows} />
          </div>
          {rows.length ? rows.map((row, i) => <article key={i} className="space-y-2 rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold text-amber-400">{row.rating}/5 ★</span><time className="text-xs text-slate-400">{row.date.slice(0, 10)} UTC</time></div>
            <p className="break-words text-sm text-slate-300">{row.tags.join(" · ") || "No experience options selected"}</p>
            {row.comment && <p className="whitespace-pre-wrap break-words text-sm">{row.comment}</p>}
          </article>) : <p className="rounded-xl border border-slate-800 p-5 text-sm text-slate-400">No feedback submitted yet. Share the shop review page with genuine customers.</p>}
        </section>}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="font-semibold">Published Google reviews</h2>
          <p className="mt-2 text-sm text-slate-400">Read and manage actual Google reviews in your Google Business Profile. ReviewAI does not currently import published reviews.</p>
          <a href="https://business.google.com/" target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm text-indigo-400 underline">Open Google Business Profile</a>
        </section>
      </div>
    </main>
  );
}

export default function AnalyticsPage(props: Props) {
  return <Suspense fallback={<p className="p-8">Loading shop analytics...</p>}><AnalyticsContent {...props} /></Suspense>;
}
