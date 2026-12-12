import { z } from "zod";
import { businessTypes, businessTypeLabel } from "./businessTypes";
import { businessSpecialties, specialtyLabel } from "./businessSpecialties";
import { fulfilmentOptions } from "./makers";

// Only predefined public options can leave the browser. Never send profile free text.
export const profileFacts = z
  .object({
    type: z.enum(businessTypes),
    specialties: z
      .array(z.enum(businessSpecialties))
      .min(1)
      .max(8)
      .refine((xs) => new Set(xs).size === xs.length),
    fulfilment: z.enum(fulfilmentOptions),
  })
  .strict();
export type ProfileFacts = z.infer<typeof profileFacts>;
export const profilePrompt = z
  .object({ facts: profileFacts, consent: z.literal(true) })
  .strict();
export function publicFacts(f: ProfileFacts) {
  return {
    category: businessTypeLabel(f.type),
    offerings: f.specialties.map(specialtyLabel),
    fulfilment: f.fulfilment,
  };
}
const channel: Record<ProfileFacts["fulfilment"], string> = {
  Pickup: "Message us to arrange pickup.",
  "Maker delivery": "Ask us about delivery to your area.",
  "Pickup or maker delivery":
    "Contact us to arrange pickup or ask about delivery.",
  "Market collection": "Ask where and when to collect at the market.",
  "Dine-in": "Contact us about visiting for a meal.",
  "Dine-in and takeaway": "Join us for a meal or contact us for takeaway.",
  "Direct enquiry": "Contact us to discuss what you need.",
};
export function localIntroduction(f: ProfileFacts) {
  const items = new Intl.ListFormat("en", { type: "conjunction" }).format(
    publicFacts(f).offerings.map((x) => x.toLowerCase()),
  );
  return "We offer " + items + ". " + channel[f.fulfilment];
}
const draft = z
  .object({
    bio: z
      .string()
      .trim()
      .min(15)
      .max(420)
      .refine(
        (s) =>
          !/[<>@\d]|https?:|www\.|\b(?:certified|organic|award|guaranteed|halal|vegan|free|best|allergen|gluten|licensed)\b/i.test(
            s,
          ),
      ),
  })
  .strict();
export function readIntroduction(value: unknown) {
  if (typeof value !== "string" || value.length > 1200) return null;
  try {
    const parsed = draft.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data.bio : null;
  } catch {
    return null;
  }
}
