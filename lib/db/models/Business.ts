
import mongoose, { Schema, Types } from "mongoose";
import type { Model } from "mongoose";

// Supported business categories

export const BUSINESS_CATEGORIES = [
  "Retail Store",
  "Restaurant",
  "Cafe",
  "Salon",
  "Hotel",
  "Gym",
  "Clinic",
  "Dental Clinic",
  "Electronics Store",
  "Clothing Store",
  "Bike Dealer / Showroom",
  "Car Dealer / Showroom",
  "Used Bike Dealer",
  "Used Car Dealer",
  "Automobile Service",
  "Bike Accessories Store",
  "Education",
  "Professional Services",
  "Other",
] as const;


export type BusinessCategory =
  (typeof BUSINESS_CATEGORIES)[number];

// Business document structure
export interface IBusiness {
  ownerId: Types.ObjectId;
  name: string;
  slug: string;
  category: BusinessCategory;
  description: string;
  address: string;
  city: string;
  state: string;
  country: string;
  phone: string;
  website: string;
  googleReviewUrl: string;
  instagramUrl?: string;
  whatsappChannelUrl?: string;
  logo: string;
  isActive: boolean;
  pendingApproval?: boolean;
  approvalRejected?: boolean;
  recordedRevenuePaise?: number;
  aiCreditsRemaining: number;
  aiCreditsUsed: number;
  lastAIRequestAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// MongoDB business schema
const BusinessSchema = new Schema<IBusiness>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
      immutable: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      validate: {
        validator: (value: string) => value !== "demo",
        message: "This business slug is reserved.",
      },
    },

    category: {
      type: String,
      enum: BUSINESS_CATEGORIES,
      required: true,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    address: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    city: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    state: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },

    country: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "India",
    },

    phone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "",
    },

    website: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: "",
    },

    googleReviewUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: "",
    },

    instagramUrl: { type: String, trim: true, maxlength: 2048, default: "" },
    whatsappChannelUrl: { type: String, trim: true, maxlength: 2048, default: "" },

    logo: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: false,
    },
    pendingApproval: { type: Boolean, default: false },
    approvalRejected: { type: Boolean, default: false },
    recordedRevenuePaise: { type: Number, default: 0, min: 0 },

    aiCreditsRemaining: { type: Number, default: 0, min: 0 },
    aiCreditsUsed: { type: Number, default: 0, min: 0 },
    lastAIRequestAt: { type: Date },
  },

  {
    timestamps: true,
    collection: "businesses",
  }
);

BusinessSchema.index(
  { ownerId: 1 },
  { name: "one_pending_business_per_owner", unique: true, partialFilterExpression: { pendingApproval: true } }
);

// Prevent model recompilation errors
// during Next.js hot reload
const Business =
  (mongoose.models.Business as
    | Model<IBusiness>
    | undefined) ||
  mongoose.model<IBusiness>(
    "Business",
    BusinessSchema
  );

export default Business;
