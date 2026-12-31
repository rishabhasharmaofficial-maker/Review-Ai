import mongoose from "mongoose";

const [id, confirmation] = process.argv.slice(2);
if (!mongoose.isObjectIdOrHexString(id) || confirmation !== "--confirm-paid") {
  console.error("Usage: node --env-file-if-exists=.env.local scripts/activate-business.mjs BUSINESS_ID --confirm-paid");
  process.exit(1);
}
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI missing");
try {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "reviewai", serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const _id = new mongoose.Types.ObjectId(id);
  const businesses = db.collection("businesses");
  const business = await businesses.findOne({ _id, isActive: true });
  if (!business) throw new Error("Active business not found");
  const owner = await db.collection("users").findOne({ _id: business.ownerId, isActive: true, role: "business", emailVerified: { $type: "date" } });
  if (!owner) throw new Error("Business owner must verify their email first");
  const paidFrom = new Date();
  const paidUntil = new Date(paidFrom);
  paidUntil.setUTCFullYear(paidUntil.getUTCFullYear() + 1);
  const result = await businesses.updateOne({ _id, isActive: true, $or: [{ paidUntil: null }, { paidUntil: { $lte: paidFrom } }] }, { $set: { paidFrom, paidUntil } });
  if (result.modifiedCount !== 1) throw new Error("Plan already active or business unavailable; no change made");
  console.log("Plan activated:", id, "until", paidUntil.toISOString());
} finally { await mongoose.disconnect(); }
