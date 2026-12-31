import { z } from "zod";

export const EXPERIENCE_TAGS = [
  "Good Service", "Friendly Staff", "Clean Place", "Good Quality",
  "Affordable Price", "Quick Service", "Helpful Staff", "Well Organized",
  "Good Value for Money", "Great Atmosphere", "Wide Selection",
  "Long Waiting Time", "Service Could Improve", "Price Could Be Better",
  "Needs Improvement",
] as const;

export const LANGUAGES = ["English", "Hindi", "Hinglish", "Punjabi"] as const;
export const TONES = ["Friendly", "Professional", "Casual"] as const;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugSchema = z.string().min(3).max(100).regex(SLUG_PATTERN);
export const reviewSchema = z.object({
  slug: slugSchema,
  rating: z.number().int().min(1).max(5),
  tags: z.array(z.enum(EXPERIENCE_TAGS)).max(EXPERIENCE_TAGS.length)
    .transform((tags) => [...new Set(tags)]),
  feedback: z.string().trim().max(1000).optional().default(""),
  language: z.enum(LANGUAGES),
  tone: z.enum(TONES),
}).strict().refine((value) => value.tags.length > 0 || value.feedback.length > 0,
  { message: "Choose an experience option or describe your experience." });
