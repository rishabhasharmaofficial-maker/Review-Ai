import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import mongoose, { Schema, type Model } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";

interface Bucket { _id: string; count: number; expiresAt: Date }
const schema = new Schema<Bucket>({
  _id: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
}, { collection: "rate_limits", versionKey: false });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
const BucketModel = (mongoose.models.RateLimit as Model<Bucket> | undefined)
  || mongoose.model<Bucket>("RateLimit", schema);

export function clientKey(request: Request): string {
  // The configured reverse proxy MUST overwrite this header; never trust arbitrary client headers.
  const header = process.env.TRUSTED_CLIENT_IP_HEADER
    || (process.env.VERCEL === "1" ? "x-vercel-forwarded-for" : "");
  const value = header ? request.headers.get(header)?.split(",")[0]?.trim() : "";
  return value && isIP(value) ? value : "unknown";
}

export function positiveLimit(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > 1_000_000) throw new Error("Invalid usage limit configuration");
  return value;
}

export interface LimitRule { scope: string; key: string; max: number; windowMs: number }
export async function consumeLimits(rules: LimitRule[]): Promise<boolean> {
  await connectDB();
  await BucketModel.init();
  const secret = process.env.AUTH_SECRET || (process.env.NODE_ENV === "development" ? "reviewai-local-development" : "");
  if (!secret) throw new Error("Rate limiting secret is not configured");
  const now = Date.now();
  for (const rule of rules) {
    const window = Math.floor(now / rule.windowMs);
    const id = createHmac("sha256", secret).update(JSON.stringify([rule.scope, rule.key, window])).digest("hex");
    const expiresAt = new Date((window + 1) * rule.windowMs + 60000);
    const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt } };
    let bucket;
    try {
      bucket = await BucketModel.findOneAndUpdate({ _id: id }, update, { upsert: true, new: true, setDefaultsOnInsert: false }).lean();
    } catch (error) {
      if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
      bucket = await BucketModel.findOneAndUpdate({ _id: id }, update, { new: true }).lean();
    }
    if (!bucket || bucket.count > rule.max) return false;
  }
  return true;
}
