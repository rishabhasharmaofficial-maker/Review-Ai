
import mongoose, { Schema } from "mongoose";
import type { Model } from "mongoose";

// User account roles
export type UserRole = "business" | "admin";

// TypeScript interface
export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  passwordResetHash?: string;
  passwordResetExpiresAt?: Date;
  sessionVersion?: number;
  adminTotpLastStep?: number;
  role: UserRole;
  image?: string;
  emailVerified: Date | null;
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

    passwordResetHash: { type: String, select: false, index: true, sparse: true },
    passwordResetExpiresAt: { type: Date, select: false },
    sessionVersion: { type: Number, default: 0, min: 0 },
    adminTotpLastStep: { type: Number, select: false, min: 0 },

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
