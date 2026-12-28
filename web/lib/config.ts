/**
 * Product identity and demo switches. The product name is a working name:
 * renaming it is a change to this file only.
 */
export const PRODUCT = {
  name: "ReLoop",
  /** Text set next to the logo mark. Split so the second part can be accented. */
  logoText: { lead: "Re", tail: "Loop" },
  tagline: {
    en: "Your scrap, weighed fairly. Your city, closed loop.",
    ur: "آپ کا کباڑ، ایمانداری سے تولا ہوا۔ آپ کا شہر، مکمل لوپ۔",
  },
  description: {
    en: "ReLoop makes recyclable-waste collection in Pakistan digital, trusted and rewarding: book a pickup, get weighed fairly, paid in cash, and earn rewards when your waste reaches a recycler.",
    ur: "ری لوپ پاکستان میں قابلِ تجدید کچرے کی وصولی کو ڈیجیٹل، قابلِ اعتماد اور فائدہ مند بناتا ہے۔",
  },
  pilotCity: { en: "Nawabshah", ur: "نوابشاہ" },
  province: { en: "Sindh", ur: "سندھ" },
  supportPhone: "+92 244 9370 100",
  supportEmail: "hello@reloop.pk",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://reloop.vercel.app",
} as const;

/*
 * Demo accounts on sign-in, the floating role switcher and "Reset demo data" appear only
 * in demo data mode. The mode comes from NEXT_PUBLIC_DATA_MODE; see `lib/mode.ts` and
 * `useDataMode()` in `lib/data/queries.ts`.
 */

/** One-time code accepted by the demo phone sign-in. */
export const DEMO_OTP = "1234";
