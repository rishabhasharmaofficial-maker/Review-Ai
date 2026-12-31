import mongoose, { Schema } from "mongoose";

const AIUsageSchema = new Schema({
  businessSlug: { type: String, required: true },
  model: { type: String, required: true },
  status: {
    type: String,
    enum: ["pending", "completed", "failed"],
    required: true,
  },
  draftGenerated: { type: Boolean, default: false },
  inputTokens: { type: Number, default: null },
  outputTokens: { type: Number, default: null },
}, { timestamps: true });

AIUsageSchema.index({ businessSlug: 1, createdAt: -1 });

export default mongoose.models.AIUsage ||
  mongoose.model("AIUsage", AIUsageSchema);
