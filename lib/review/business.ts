import Business from "@/lib/db/models/Business";
import User from "@/lib/db/models/User";
import { connectDB } from "@/lib/db/mongoose";
import { slugSchema } from "@/lib/review/options";
import { creditCycle } from "@/lib/review/credit-cycle";

export async function activeReviewBusiness(slug: string) {
  if (slug === "demo" || !slugSchema.safeParse(slug).success) return null;
  await connectDB();
  const business = await Business.findOne({ slug, isActive: true })
    .select("name slug city state country ownerId googleReviewUrl paidFrom paidUntil").lean();
  if (!business) return null;
  const owner = await User.findOne({ _id: business.ownerId, role: "business", isActive: true }).select("emailVerified").lean();
  if (!owner) return null;
  const cycle = creditCycle(business.paidFrom, business.paidUntil);
  const aiEnabled = Boolean(cycle && (process.env.NODE_ENV === "development" || owner.emailVerified));
  return { ...business, aiEnabled, cycle };
}
