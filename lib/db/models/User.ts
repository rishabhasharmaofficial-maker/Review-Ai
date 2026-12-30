
import mongoose, { Schema } from "mongoose";
import type { Model } from "mongoose";

// User account roles
export type UserRole = "business" | "admin";

// TypeScript interface
export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  image?: string;
  emailVerified: Date | null;
  sessionVersion?: number;
  paidUntil?: Date | null;
  verifyTokenHash?: string;
  verifyExpires?: Date;
  resetTokenHash?: string;
  resetExpires?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// User database schema
const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: ["business", "admin"],
      default: "business",
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    emailVerified: {
      type: Date,
      default: null,
    },

    sessionVersion: { type: Number, default: 0 },
    paidUntil: { type: Date, default: null },
    verifyTokenHash: { type: String, select: false },
    verifyExpires: { type: Date, select: false },
    resetTokenHash: { type: String, select: false },
    resetExpires: { type: Date, select: false },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "users",
  }
);

// Prevent duplicate model registration
const User =
  (mongoose.models.User as Model<IUser> | undefined) ||
  mongoose.model<IUser>("User", UserSchema);

export default User;
