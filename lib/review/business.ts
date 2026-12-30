import Business from "@/lib/db/models/Business";
import User from "@/lib/db/models/User";
import { connectDB } from "@/lib/db/mongoose";
import { slugSchema } from "@/lib/review/options";

export async function activeReviewBusiness(slug: string) {
  if (slug === "demo" || !slugSchema.safeParse(slug).success) return null;
  await connectDB();
  const business = await Business.findOne({ slug, isActive: true })
    .select("name slug city state country ownerId googleReviewUrl").lean();
  if (!business) return null;
  const owner = await User.exists({ _id: business.ownerId, role: "business", isActive: true });
  return owner ? business : null;
}
