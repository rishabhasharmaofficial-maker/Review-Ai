import mongoose, { Schema } from "mongoose";
import { createHash } from "node:crypto";

const schema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { versionKey: false, collection: "reviewai_request_limits" });

const RequestLimit = mongoose.models.RequestLimit || mongoose.model("RequestLimit", schema);

// Fixed-window counters shared by all app instances. Caller must connect first.
export async function allowRequest(key: string, limit: number, windowMs: number) {
  await RequestLimit.init();
  const bucket = Math.floor(Date.now() / windowMs);
  const id = createHash("sha256").update(`${key}:${bucket}`).digest("hex");
  const update = {
    $inc: { count: 1 },
    $setOnInsert: { expiresAt: new Date((bucket + 2) * windowMs) },
  };
  const options = { returnDocument: "after" as const, upsert: true };
  const record = await RequestLimit.findOneAndUpdate({ _id: id }, update, options).catch(async (error: unknown) => {
    if (typeof error !== "object" || error === null || !("code" in error) || error.code !== 11000) throw error;
    return RequestLimit.findOneAndUpdate({ _id: id }, update, { returnDocument: "after" });
  });
  return Boolean(record && record.count <= limit);
}
