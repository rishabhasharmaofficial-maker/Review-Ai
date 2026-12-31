import mongoose, { Schema } from "mongoose";
import type { Model } from "mongoose";

interface FeedbackEvent {
  businessSlug: string;
  eventId: string;
  kind: "feedback" | "google_click";
  rating?: number;
  tags?: string[];
  comment?: string;
  createdAt: Date;
}

const schema = new Schema<FeedbackEvent>({
  businessSlug: { type: String, required: true },
  eventId: { type: String, required: true },
  kind: { type: String, enum: ["feedback", "google_click"], required: true },
  rating: { type: Number, min: 1, max: 5 },
  tags: [String],
  comment: { type: String, maxlength: 1000 },
  createdAt: { type: Date, default: Date.now, required: true },
});

schema.index({ businessSlug: 1, eventId: 1 }, { unique: true });
schema.index({ businessSlug: 1, kind: 1, createdAt: -1 });

export default (mongoose.models.FeedbackEvent as Model<FeedbackEvent> | undefined) ||
  mongoose.model<FeedbackEvent>("FeedbackEvent", schema);
