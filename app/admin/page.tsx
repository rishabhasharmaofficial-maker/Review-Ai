import { Suspense } from "react";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";
import { auth, signOut } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import User from "@/lib/db/models/User";
import Business from "@/lib/db/models/Business";
import AIUsage from "@/lib/db/models/AIUsage";
import { getSocialLinks, socialLink, SiteSettingsModel } from "@/lib/site-settings";
import PendingNotice from "./PendingNotice";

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
  costInput: number;
  costOutput: number;
  pricedCalls: number;
};

async function logout() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || !mongoose.isObjectIdOrHexString(session.user.id)) {
    redirect("/login");
  }

  await connectDB();
  const admin = await User.exists({
    _id: session.user.id, role: "admin", isActive: true,
  });
  if (!admin) notFound();
}

async function addCredits(slug: string, formData: FormData) {
  "use server";
  await requireAdmin();

  const amount = Number(formData.get("credits"));
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100000) {
    throw new Error("Enter between 1 and 100,000 whole credits.");
  }

  const payment = String(formData.get("paymentInr") ?? "").trim();
  if (payment && !/^\d{1,7}(?:\.\d{1,2})?$/.test(payment)) {
    throw new Error("Enter a valid INR amount with up to two decimal places.");
  }
  const paymentPaise = payment ? Math.round(Number(payment) * 100) : 0;

  const result = await Business.updateOne(
    { slug, pendingApproval: { $ne: true }, approvalRejected: { $ne: true } },
    { $inc: { aiCreditsRemaining: amount, recordedRevenuePaise: paymentPaise } }
  );
  if (result.matchedCount !== 1) notFound();
  revalidatePath("/admin");
}

async function setShopActive(slug: string, active: boolean, pending: boolean) {
  "use server";
  await requireAdmin();
  const result = await Business.updateOne(
    { slug, isActive: !active, pendingApproval: pending ? true : { $ne: true }, approvalRejected: { $ne: true } },
    { $set: { isActive: active, pendingApproval: false } }
  );
  if (result.matchedCount !== 1) notFound();
  revalidatePath("/admin");
}

async function rejectShop(slug: string) {
  "use server";
  await requireAdmin();
  const result = await Business.updateOne(
    { slug, isActive: false, pendingApproval: true },
    { $set: { isActive: false, pendingApproval: false, approvalRejected: true } }
  );
  if (result.matchedCount !== 1) notFound();
  revalidatePath("/admin");
}

async function saveSocialLinks(formData: FormData) {
  "use server";
  await requireAdmin();
  const whatsapp = String(formData.get("whatsapp") ?? "").trim();
  const instagram = String(formData.get("instagram") ?? "").trim();
  const wa = socialLink(whatsapp, "whatsapp");
  const ig = socialLink(instagram, "instagram");
  if ((whatsapp && !wa) || (instagram && !ig)) redirect("/admin?social=invalid#social-settings");
  await SiteSettingsModel.updateOne({ _id: "public-social" }, { $set: { whatsapp: wa ?? "", instagram: ig ?? "" } }, { upsert: true });
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?social=saved#social-settings");
}

type AdminProps = { searchParams: Promise<{ social?: string }> };

async function AdminContent({ searchParams }: AdminProps) {
  await requireAdmin();
  const socialStatus = (await searchParams).social;
  const social = await getSocialLinks();

  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const pricedModel = process.env.GROQ_PRICED_MODEL || process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  const inputRate = process.env.GROQ_INPUT_INR_PER_MILLION;
  const outputRate = process.env.GROQ_OUTPUT_INR_PER_MILLION;
  const pricingReady = Boolean(inputRate?.trim() && outputRate?.trim() &&
    Number.isFinite(Number(inputRate)) && Number.isFinite(Number(outputRate)) &&
    Number(inputRate) >= 0 && Number(outputRate) >= 0);
  const priced = { $and: [
    { $eq: ["$status", "completed"] },
    { $eq: ["$model", pricedModel] },
    { $isNumber: "$inputTokens" },
    { $isNumber: "$outputTokens" },
  ] };
  const [businesses, owners, usage] = await Promise.all([
    Business.find().select("name slug category city ownerId isActive pendingApproval approvalRejected recordedRevenuePaise googleReviewUrl aiCreditsRemaining aiCreditsUsed").lean(),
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
        costInput: { $sum: { $cond: [priced, "$inputTokens", 0] } },
        costOutput: { $sum: { $cond: [priced, "$outputTokens", 0] } },
        pricedCalls: { $sum: { $cond: [priced, 1, 0] } },
        lastActivity: { $max: "$createdAt" },
      } },
    ]),
  ]);

  const ownerById = new Map(owners.map((owner) => [owner._id.toString(), owner]));
  const usageBySlug = new Map(usage.map((item) => [item._id, item]));
  const active = businesses.filter((business) =>
    business.isActive && !business.pendingApproval && ownerById.get(business.ownerId.toString())?.isActive
  ).length;
  const total = (key: "requests" | "credits" | "credits30" | "drafts" | "failed" | "pending" | "missingUsage" | "input" | "output") =>
    usage.reduce((sum, item) => sum + item[key], 0);
  const formatCost = (input: number, output: number) => pricingReady
    ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 4, minimumFractionDigits: 2 })
      .format((input * Number(inputRate) + output * Number(outputRate)) / 1_000_000)
    : "Not configured";
  const pricedCalls = usage.reduce((sum, item) => sum + item.pricedCalls, 0);
  const totalCost = formatCost(
    usage.reduce((sum, item) => sum + item.costInput, 0),
    usage.reduce((sum, item) => sum + item.costOutput, 0),
  );
  const pendingShops = businesses.filter((business) => business.pendingApproval === true).length;
  const rejectedShops = businesses.filter((business) => business.approvalRejected === true).length;
  const formatRevenue = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);
  const totalRevenue = businesses.reduce((sum, business) => sum + (business.recordedRevenuePaise ?? 0), 0);
  const cards = [
    ["Registered shops", businesses.length],
    ["Active shops", active],
    ["Pending approval", pendingShops],
    ["Inactive shops", businesses.length - active - pendingShops - rejectedShops],
    ["Rejected requests", rejectedShops],
    ["Business accounts", owners.length],
    ["Shop credits remaining", businesses.reduce((sum, business) => sum + (business.aiCreditsRemaining ?? 0), 0)],
    ["Shop credits spent", businesses.reduce((sum, business) => sum + (business.aiCreditsUsed ?? 0), 0)],
    ["Completed AI calls", total("credits")],
    ["Completed calls · last 30 days", total("credits30")],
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
      status: business.pendingApproval ? "Pending approval" : business.approvalRejected ? "Rejected" : !business.isActive ? "Suspended" : owner?.isActive ? "Active" : "Owner unavailable",
      rejected: business.approvalRejected === true,
      revenuePaise: business.recordedRevenuePaise ?? 0,
      pendingApproval: business.pendingApproval === true,
      google: business.googleReviewUrl ? "Configured" : "Not configured",
      isActive: business.isActive,
      ownerActive: Boolean(owner?.isActive),
      remaining: business.aiCreditsRemaining ?? 0,
      spent: business.aiCreditsUsed ?? 0,
      usage: usageBySlug.get(business.slug),
    };
  }).sort((a, b) => Number(b.pendingApproval) - Number(a.pendingApproval) || (b.usage?.credits || 0) - (a.usage?.credits || 0));

  return (
    <main className="min-h-screen bg-[#0b0f1a] px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/" className="text-sm text-indigo-400 hover:text-indigo-300">ReviewAI · Home</Link>
            <p className="mt-1 text-xs text-slate-400">Owner only</p>
            <h1 className="mt-2 text-3xl font-bold">Admin Dashboard</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <PendingNotice count={pendingShops} />
            <form action={logout}>
              <button className="rounded-xl border border-slate-700 px-4 py-2 text-sm">Log out</button>
            </form>
          </div>
        </header>
        <section id="pending-requests" className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
          <div>
            <h2 className="text-xl font-semibold">Business approval requests ({pendingShops})</h2>
            <p className="mt-1 text-sm text-slate-400">Verify payment before approving. New requests appear while this page is open.</p>
          </div>
          {rows.filter(row => row.pendingApproval).map(row => (
            <article key={row.slug} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700 p-4">
              <div className="min-w-0">
                <h3 className="break-words font-semibold">{row.name}</h3>
                <p className="break-all text-sm text-slate-400">{row.owner}</p>
                <p className="text-xs text-slate-400">{row.detail}</p>
                {!row.ownerActive && <p className="text-xs text-amber-400">Owner account inactive or unavailable.</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={setShopActive.bind(null, row.slug, true, true)}>
                  <button disabled={!row.ownerActive} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold disabled:opacity-50">Approve shop</button>
                </form>
                <form action={rejectShop.bind(null, row.slug)}>
                  <button className="rounded-lg border border-red-500/40 px-4 py-2 text-sm text-red-400">Reject request</button>
                </form>
              </div>
            </article>
          ))}
          {!pendingShops && <p className="text-sm text-slate-400">No pending business requests.</p>}
        </section>
        <section id="social-settings" className="scroll-mt-4 space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="text-xl font-semibold">Website social links</h2>
          <p className="text-sm text-slate-400">Set the official ReviewAI pages displayed on your homepage.</p>
          {socialStatus === "saved" && <p role="status" className="text-sm text-emerald-400">Social links saved.</p>}
          {socialStatus === "invalid" && <p role="alert" className="text-sm text-red-400">Enter valid HTTPS Instagram profile and WhatsApp channel links, or leave a field blank.</p>}
          <form action={saveSocialLinks} className="space-y-3">
            <label className="block text-sm text-slate-300">Instagram profile URL
              <input name="instagram" type="url" defaultValue={social.instagram} maxLength={2048} placeholder="https://www.instagram.com/yourprofile/" className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white" />
            </label>
            <label className="block text-sm text-slate-300">WhatsApp channel URL
              <input name="whatsapp" type="url" defaultValue={social.whatsapp} maxLength={2048} placeholder="https://whatsapp.com/channel/..." className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-white" />
            </label>
            <button className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold">Save social links</button>
            <Link href="/#social" className="ml-4 text-sm text-indigo-400">View on homepage</Link>
          </form>
        </section>
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Estimated AI expense · tracked lifetime</p>
          <p className="mt-2 text-3xl font-bold">{totalCost}</p>
          <p className="mt-2 text-xs text-slate-400">
            {pricingReady
              ? `${pricedCalls} of ${total("credits")} completed calls covered at configured rates for ${pricedModel}. Failed, pending, missing-token and other-model costs are excluded. This is not an invoice.`
              : "Configure GROQ_INPUT_INR_PER_MILLION and GROQ_OUTPUT_INR_PER_MILLION to enable estimates."}
          </p>
        </section>
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
          <p className="text-sm text-slate-400">Manually recorded credit payments</p>
          <p className="mt-2 text-3xl font-bold text-emerald-400">{formatRevenue(totalRevenue)}</p>
          <p className="mt-2 text-xs text-slate-400">Amounts entered by an admin during credit top-ups. Not a payment gateway, bank balance or complete accounting ledger.</p>
        </section>
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Shop Approvals &amp; Credit Management</h2>
            <p className="mt-1 text-sm text-slate-400">Verify payment before approving a shop. Allocate credits separately after approval.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rows.filter(row => !row.pendingApproval).map((row) => (
              <article key={row.slug} className="space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold">{row.name}</h3>
                    <p className="break-all text-xs text-slate-400">{row.owner}</p>
                  </div>
                  <span className={row.pendingApproval ? "text-sm text-amber-400" : row.status === "Active" ? "text-sm text-emerald-400" : "text-sm text-slate-400"}>{row.status}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-slate-400">Credits remaining</p>
                    <p className="text-2xl font-bold text-emerald-400">{row.remaining.toLocaleString("en-IN")}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Credits spent</p>
                    <p className="text-2xl font-bold">{row.spent.toLocaleString("en-IN")}</p>
                  </div>
                </div>
                <p className="text-sm text-slate-400">Estimated AI expense: <span className="font-semibold text-white">{formatCost(row.usage?.costInput ?? 0, row.usage?.costOutput ?? 0)}</span>{pricingReady && <span className="ml-2 text-xs">({row.usage?.pricedCalls ?? 0} of {row.usage?.credits ?? 0} completed calls)</span>}</p>
                <p className="text-sm text-slate-400">Recorded payments: <span className="font-semibold text-emerald-400">{formatRevenue(row.revenuePaise)}</span></p>
                {!row.pendingApproval && !row.rejected && <form action={addCredits.bind(null, row.slug)} className="flex flex-wrap items-end gap-2">
                  <label className="min-w-[100px] flex-1 text-xs text-slate-400">
                    Credits to add
                    <input name="credits" type="number" min={1} max={100000} step={1} required
                      defaultValue={10} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white" />
                  </label>
                  <label className="min-w-[120px] flex-1 text-xs text-slate-400">
                    Payment received (₹, optional)
                    <input name="paymentInr" type="number" min={0} max={9999999.99} step="0.01"
                      placeholder="0.00" className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-white" />
                  </label>
                  <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold hover:bg-indigo-500">Add Credits</button>
                </form>}
                {row.pendingApproval && <p className="text-sm text-amber-400">Payment verification required. Review page and QR code are locked.</p>}
                {!row.rejected && <form action={setShopActive.bind(null, row.slug, row.pendingApproval || !row.isActive, row.pendingApproval)}>
                  <button type="submit" className={`w-full rounded-lg border px-3 py-2 text-sm ${row.isActive && !row.pendingApproval ? "border-red-500/40 text-red-400" : "border-emerald-500/40 text-emerald-400"}`}>
                    {row.pendingApproval ? "Approve shop" : row.isActive ? "Suspend shop" : "Reactivate shop"}
                  </button>
                </form>}
                {row.pendingApproval && (
                  <form action={rejectShop.bind(null, row.slug)}>
                    <button type="submit" className="w-full rounded-lg border border-red-500/40 px-3 py-2 text-sm text-red-400">Reject request</button>
                  </form>
                )}
                {row.rejected && <p className="text-sm text-slate-400">Rejected. The owner can submit a new request.</p>}
                {!row.ownerActive && <p className="text-xs text-amber-400">Shop owner account is unavailable or inactive.</p>}
                {row.status === "Active" && (
                  <a href={`/r/${row.slug}`} target="_blank" rel="noopener noreferrer"
                    className="inline-block text-sm text-indigo-400 underline">Open customer review page</a>
                )}
              </article>
            ))}
          </div>
          {rows.length === 0 && <p className="rounded-xl border border-slate-800 p-4 text-sm text-slate-400">No registered shops yet. Register a business using a separate shop-owner account before adding credits.</p>}
        </section>
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {cards.map(([label, value]) => (
            <article key={label} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs text-slate-400">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value.toLocaleString("en-IN")}</p>
            </article>
          ))}
        </section>
        <p className="text-sm text-slate-400">
          Shops start with zero credits. One AI attempt uses one credit, reserved before calling the provider. Failed or interrupted provider calls are not automatically refunded. Spent credits count from the start of credit enforcement; completed calls include earlier tracked usage and admin demo calls. Token counts are not a billing statement.
          {total("missingUsage") > 0 && ` ${total("missingUsage")} completed requests have incomplete token data.`}
        </p>
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Shop usage</h2>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  {["Shop / owner", "Status", "Google link", "Credits remaining", "Credits spent", "Completed calls", "30-day calls", "Input tokens", "Output tokens", "Drafts", "Failed / pending", "Last request"].map((label) => (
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
                    <td className="p-3 font-semibold">{row.remaining.toLocaleString("en-IN")}</td>
                    <td className="p-3">{row.spent.toLocaleString("en-IN")}</td>
                    <td className="p-3">{row.usage?.credits ?? 0}</td>
                    <td className="p-3">{row.usage?.credits30 ?? 0}</td>
                    <td className="p-3">{(row.usage?.input ?? 0).toLocaleString("en-IN")}</td>
                    <td className="p-3">{(row.usage?.output ?? 0).toLocaleString("en-IN")}</td>
                    <td className="p-3">{row.usage?.drafts ?? 0}</td>
                    <td className="p-3">{row.usage?.failed ?? 0} / {row.usage?.pending ?? 0}</td>
                    <td className="p-3">{row.usage?.lastActivity?.toISOString().slice(0, 10) || "—"}</td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><td colSpan={12} className="p-6 text-center text-slate-400">No registered shops yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h2 className="font-semibold">Demo and other unattributed usage</h2>
          {usage.filter((item) => !rows.some((row) => row.slug === item._id)).map((item) => (
            <p key={item._id} className="mt-2 text-sm text-slate-300">
              {item._id === "demo" ? "Demo" : item._id}: {item.credits} completed calls · {item.input + item.output} reported tokens · {item.failed} failed · {item.pending} pending
            </p>
          ))}
          {!usage.some((item) => !rows.some((row) => row.slug === item._id)) && <p className="mt-2 text-sm text-slate-400">No usage yet.</p>}
        </section>
      </div>
    </main>
  );
}

export default function AdminPage(props: AdminProps) {
  return <Suspense fallback={<p className="p-8">Loading admin dashboard...</p>}><AdminContent {...props} /></Suspense>;
}
