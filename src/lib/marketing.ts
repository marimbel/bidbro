import { z } from "zod";

export const MarketingLeadSchema = z.object({
  kind: z.enum(["demo", "waitlist", "contact"]),
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Enter a valid email").max(200),
  audience: z.enum(["contractor", "homeowner", "partner"]).optional(),
  message: z.string().trim().max(2000).optional(),
});
export type MarketingLead = z.infer<typeof MarketingLeadSchema>;
