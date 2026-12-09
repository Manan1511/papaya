// The contact form and reviews: what shoppers may send, and the wording around the forms that the admin
// can change. Safe to import from the browser.
import { z } from "zod";

const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`);
const required = (max: number, message: string) => text(max).min(1, message);

export const formsSettingsSchema = z.object({
  contactOpen: z.boolean(),
  contactTitle: required(120, "Add a title for the contact page"),
  contactIntro: text(400),
  contactEmail: z.union([z.literal(""), z.email("Enter a valid contact email")]),
  contactPhone: text(40),
  contactTopics: z.array(required(60, "Remove the empty topic")).max(10, "Keep it to 10 topics"),
  contactThanks: required(300, "Add the message shown after sending"),
  reviewsOpen: z.boolean(),
  reviewsTitle: required(120, "Add a title for the reviews page"),
  reviewsIntro: text(400),
  reviewsEmpty: required(200, "Add the text shown when there are no reviews"),
  reviewThanks: required(300, "Add the message shown after a review is sent"),
  // The dropdowns under each product's buy button. A dropdown with no text is left out. Entries saved
  // before these existed read as the shipped wording.
  productShippingTitle: text(60).default("Shipping information"),
  productShippingNote: text(1500).default("Shipping is free on every order, with no minimum.\n\nOrders are generally dispatched within 5–7 business days. Delivery time after dispatch depends on your location and the courier partner, and we share tracking details once your order has shipped.\n\nWe ship within India only."),
  productFounderTitle: text(60).default("Founder's note"),
  productFounderNote: text(1500).default("A little note from the founder ♡\n\nEvery piece at Papaya is chosen with love, keeping in mind the little details that make jewellery special. I hope this one finds its way into your everyday favourites and becomes a piece you keep reaching for."),
});

export type FormsSettings = z.infer<typeof formsSettingsSchema>;

export const formsDefaults: FormsSettings = {
  contactOpen: true,
  contactTitle: "Contact",
  contactIntro: "Questions about an order, a size or a piece? Send us a message.",
  contactEmail: "papayaaccessories.06@gmail.com",
  contactPhone: "+91 73040 12250",
  contactTopics: ["Order or delivery", "Sizing", "Something else"],
  contactThanks: "Thanks for writing. We'll reply by email soon.",
  reviewsOpen: true,
  reviewsTitle: "A wall of love",
  reviewsIntro: "See how the community is shining bright with Papaya jewellery.",
  reviewsEmpty: "No reviews yet. Leave one from any product page.",
  reviewThanks: "Thank you! Your review will appear once we've read it.",
  productShippingTitle: "Shipping information",
  productShippingNote: "Shipping is free on every order, with no minimum.\n\nOrders are generally dispatched within 5–7 business days. Delivery time after dispatch depends on your location and the courier partner, and we share tracking details once your order has shipped.\n\nWe ship within India only.",
  productFounderTitle: "Founder's note",
  productFounderNote: "A little note from the founder ♡\n\nEvery piece at Papaya is chosen with love, keeping in mind the little details that make jewellery special. I hope this one finds its way into your everyday favourites and becomes a piece you keep reaching for.",
};

const email = z.string().trim().toLowerCase().max(100).pipe(z.email("Enter a valid email address."));
const name = z.string().trim().min(2, "Enter your name.").max(60, "That name is too long.");

export const contactMessageSchema = z.object({
  name,
  email,
  subject: text(100).default(""),
  message: z.string().trim().min(10, "Write a little more.").max(2000, "Keep it under 2000 characters."),
});

export const reviewSubmissionSchema = z.object({
  productId: z.string().regex(/^gid:\/\/shopify\/Product\/\d+$/),
  rating: z.coerce.number().int().min(1, "Choose a rating.").max(5),
  title: text(100).default(""),
  body: z.string().trim().min(10, "Write a little more.").max(1500, "Keep it under 1500 characters."),
  name,
  email,
});

export type Review = {
  id: string;
  name: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
  createdAt: string;
  product: { id: string; title: string; handle: string } | null;
};

// The average to one decimal, or null when there is nothing to average.
export function averageRating(reviews: { rating: number }[]): number | null {
  if (reviews.length === 0) return null;
  return Math.round((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10) / 10;
}
