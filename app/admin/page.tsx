import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import mongoose from "mongoose";
import { auth, signOut } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import Business from "@/lib/db/models/Business";
import AIUsage from "@/lib/db/models/AIUsage";

type Usage = {
  _id: string;
  requests: number;
  credits: number;
  credits30: number;
  drafts: number;
  failed: number;
  pending: number;
  missingUsage: number;
  input: number;
  output: number;
  lastActivity: Date;
};

async function logout() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

async function AdminContent() {
  const session = await auth();
  if (!session?.user?.id || !mongoose.isObjectIdOrHexString(session.user.id)) {
    redirect("/login");
  }

  await connectDB();
  const admin = await User.exists({
    _id: session.user.id, role: "admin", isActive: true,
  });
  if (!admin) notFound();

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [businesses, owners, usage] = await Promise.all([
    Business.find().select("name slug category city ownerId isActive googleReviewUrl").lean(),
    User.find({ role: "business" }).select("name email isActive").lean(),
    AIUsage.aggregate<Usage>([
      { $group: {
        _id: "$businessSlug",
        requests: { $sum: 1 },
        credits: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
        credits30: { $sum: { $cond: [{ $and: [
          { $eq: ["$status", "completed"] }, { $gte: ["$createdAt", since] },
        ] }, 1, 0] } },
        drafts: { $sum: { $cond: ["$draftGenerated", 1, 0] } },
        failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
        missingUsage: { $sum: { $cond: [{ $and: [
          { $eq: ["$status", "completed"] },
          { $or: [{ $eq: ["$inputTokens", null] }, { $eq: ["$outputTokens", null] }] },
        ] }, 1, 0] } },
        input: { $sum: "$inputTokens" },
        output: { $sum: "$outputTokens" },
        lastActivity: { $max: "$createdAt" },
      } },
    ]),
  ]);

  const ownerById = new Map(owners.map((owner) => [owner._id.toString(), owner]));
  const usageBySlug = new Map(usage.map((item) => [item._id, item]));
  const active = businesses.filter((business) =>
    business.isActive && ownerById.get(business.ownerId.toString())?.isActive
  ).length;
  const total = (key: "requests" | "credits" | "credits30" | "drafts" | "failed" | "pending" | "missingUsage" | "input" | "output") =>
    usage.reduce((sum, item) => sum + item[key], 0);
  const cards = [
    ["Registered shops", businesses.length],
    ["Active shops", active],
    ["Inactive shops", businesses.length - active],
    ["Business accounts", owners.length],
    ["AI credits used", total("credits")],
    ["AI credits · last 30 days", total("credits30")],
    ["Drafts generated", total("drafts")],
    ["Reported AI tokens", total("input") + total("output")],
    ["Failed requests", total("failed")],
    ["Pending / unconfirmed", total("pending")],
  ] as const;
  const rows = businesses.map((business) => {
    const owner = ownerById.get(business.ownerId.toString());
    return {
      slug: business.slug,
      name: business.name,
      detail: [business.category, business.city].filter(Boolean).join(" · "),
      owner: owner?.email || "Unavailable",
      status: business.isActive && owner?.isActive ? "Active" : "Inactive",
      google: business.googleReviewUrl ? "Configured" : "Not configured",
      usage: usageBySlug.get(business.slug),
    };
  }).sort((a, b) => (b.usage?.credits || 0) - (a.usage?.credits || 0));

  return (
    <main className="min-h-screen bg-[#0b0f1a] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-indigo-400">ReviewAI · Owner only</p>
            <h1 className="mt-2 text-3xl font-bold">Admin Dashboard</h1>
          </div>
          <form action={logout}>
            <button className="rounded-xl border border-slate-700 px-4 py-2 text-sm">Log out</button>
          </form>
        </header>
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {cards.map(([label, value]) => (
            <article key={label} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value.toLocaleString("en-IN")}</p>
            </article>
          ))}
        </section>
        <p className="text-sm text-slate-400">
          One credit = one completed AI request, including empty responses. Token counts are reported by the provider and are not a billing statement. Usage starts when tracking is enabled; older usage is unavailable.
          {total("missingUsage") > 0 && ` ${total("missingUsage")} completed requests have incomplete token data.`}
        </p>
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Shop usage</h2>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  {["Shop / owner", "Status", "Google link", "Credits", "30-day credits", "Input tokens", "Output tokens", "Drafts", "Failed / pending", "Last request"].map((label) => (
                    <th key={label} scope="col" className="p-3 font-medium">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.slug} className="border-t border-slate-800">
                    <td className="p-3"><p className="font-semibold">{row.name}</p><p className="text-xs text-slate-400">{row.detail}</p><p className="text-xs text-slate-400">{row.owner}</p></td>
                    <td className={`p-3 ${row.status === "Active" ? "text-emerald-400" : "text-slate-400"}`}>{row.status}</td>
                    <td className="p-3">{row.google}</td>
                    <td className="p-3">{row.usage?.credits ?? 0}</td>
                    <td className="p-3">{row.usage?.credits30 ?? 0}</td>
                    <td className="p-3">{(row.usage?.input ?? 0).toLocaleString("en-IN")}</td>
                    <td className="p-3">{(row.usage?.output ?? 0).toLocaleString("en-IN")}</td>
                    <td className="p-3">{row.usage?.drafts ?? 0}</td>
                    <td className="p-3">{row.usage?.failed ?? 0} / {row.usage?.pending ?? 0}</td>
                    <td className="p-3">{row.usage?.lastActivity?.toISOString().slice(0, 10) || "—"}</td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={10} className="p-6 text-center text-slate-400">No registered shops yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="font-semibold">Demo and other unattributed usage</h2>
          {usage.filter((item) => !rows.some((row) => row.slug === item._id)).map((item) => (
            <p key={item._id} className="mt-2 text-sm text-slate-300">
              {item._id === "demo" ? "Demo" : item._id}: {item.credits} credits · {item.input + item.output} reported tokens · {item.failed} failed · {item.pending} pending
            </p>
          ))}
          {!usage.some((item) => !rows.some((row) => row.slug === item._id)) && <p className="mt-2 text-sm text-slate-400">No usage yet.</p>}
        </section>
      </div>
    </main>
  );
}

export default function AdminPage() {
  return <Suspense fallback={<p className="p-8">Loading admin dashboard...</p>}><AdminContent /></Suspense>;
}
