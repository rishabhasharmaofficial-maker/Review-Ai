import mongoose, { Schema } from "mongoose";
import type { Model } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";

interface SiteSettings {
  _id: string;
  whatsapp: string;
  instagram: string;
}
const schema = new Schema<SiteSettings>({
  _id: { type: String, required: true },
  whatsapp: { type: String, default: "" },
  instagram: { type: String, default: "" },
}, { versionKey: false });
export const SiteSettingsModel = (mongoose.models.SiteSettings as Model<SiteSettings> | undefined) ||
  mongoose.model<SiteSettings>("SiteSettings", schema);

// Accept only official HTTPS channel and profile links.
export function socialLink(value: string | undefined, platform: "whatsapp" | "instagram") {
  if (!value) return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
    if (platform === "whatsapp") {
      if (!["whatsapp.com", "www.whatsapp.com"].includes(url.hostname) || !/^\/channel\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return undefined;
    } else {
      if (!["instagram.com", "www.instagram.com"].includes(url.hostname) || !/^\/[a-zA-Z0-9._]+\/?$/.test(url.pathname)) return undefined;
    }
    return url.origin + url.pathname;
  } catch {
    return undefined;
  }
}


export async function getSocialLinks() {
  await connectDB();
  const settings = await SiteSettingsModel.findById("public-social").lean();
  return {
    whatsapp: socialLink(settings?.whatsapp ?? process.env.REVIEWAI_WHATSAPP_CHANNEL_URL, "whatsapp") ?? "",
    instagram: socialLink(settings?.instagram ?? process.env.REVIEWAI_INSTAGRAM_URL, "instagram") ?? "",
  };
}
