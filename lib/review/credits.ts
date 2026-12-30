import mongoose, { Schema, Types, type Model } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";

interface CreditUsage {
  _id: string;
  businessId: Types.ObjectId;
  cycleKey: string;
  used: number;
  geminiAttempts?: number;
  groqAttempts?: number;
  geminiInput?: number;
  geminiOutput?: number;
  groqInput?: number;
  groqOutput?: number;
}

const schema = new Schema<CreditUsage>({
  _id: { type: String, required: true },
  businessId: { type: Schema.Types.ObjectId, required: true, index: true },
  cycleKey: { type: String, required: true },
  used: { type: Number, default: 0 },
  geminiAttempts: Number, groqAttempts: Number,
  geminiInput: Number, geminiOutput: Number, groqInput: Number, groqOutput: Number,
}, { collection: "credit_usage", versionKey: false });
const Usage = (mongoose.models.CreditUsage as Model<CreditUsage> | undefined) || mongoose.model<CreditUsage>("CreditUsage", schema);
const idFor = (businessId: Types.ObjectId, key: string) => businessId.toString() + ":" + key;

export async function reserveCredit(businessId: Types.ObjectId, cycle: { key: string; unlocked: number }) {
  await connectDB();
  const id = idFor(businessId, cycle.key);
  try {
    await Usage.updateOne({ _id: id }, { $setOnInsert: { businessId, cycleKey: cycle.key, used: 0 } }, { upsert: true });
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error;
  }
  const result = await Usage.updateOne({ _id: id, used: { $lt: cycle.unlocked } }, { $inc: { used: 1 } });
  return result.modifiedCount === 1 ? id : null;
}

export async function refundCredit(id: string) {
  await Usage.updateOne({ _id: id, used: { $gt: 0 } }, { $inc: { used: -1 } });
}

export async function recordAttempt(id: string, provider: "gemini" | "groq") {
  await Usage.updateOne({ _id: id }, { $inc: { [provider + "Attempts"]: 1 } });
}

export async function recordTokens(id: string, provider: "gemini" | "groq", input: unknown, output: unknown) {
  if (typeof input !== "number" || typeof output !== "number" || !Number.isSafeInteger(input) || !Number.isSafeInteger(output) || input < 0 || output < 0) return;
  try { await Usage.updateOne({ _id: id }, { $inc: { [provider + "Input"]: input, [provider + "Output"]: output } }); }
  catch { console.error("Unable to record provider token totals"); }
}

export async function creditUsage(businessId: Types.ObjectId, key: string) {
  await connectDB();
  return Usage.findById(idFor(businessId, key)).lean();
}
