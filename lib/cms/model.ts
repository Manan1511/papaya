import { z } from "zod";
import { type FormsSettings, formsSettingsSchema } from "../forms";
import { type ShippingSettings, shippingSettingsSchema } from "../shipping";
import { type RichText, richTextSchema } from "./rich-text";

export const diaryCategories = ["Travel", "Style", "Lifestyle"] as const;

// Lowercase words joined by single hyphens. It becomes the page address, so it's kept strict.
export const slugSchema = z
  .string()
  .trim()
  .min(1, "Add a web address")
  .max(100, "Keep the web address under 100 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens");

export const pageContentSchema = z.object({
  title: z.string().trim().min(1, "Add a title").max(120),
  intro: z.string().trim().max(400),
  body: richTextSchema,
});

export const postContentSchema = z.object({
  title: z.string().trim().min(1, "Add a title").max(120),
  category: z.enum(diaryCategories),
  excerpt: z.string().trim().max(300),
  featured: z.boolean(),
  publishedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date"),
  body: richTextSchema,
});

export type PageContent = z.infer<typeof pageContentSchema>;
export type PostContent = z.infer<typeof postContentSchema>;
export type DiaryCategory = (typeof diaryCategories)[number];

// One CMS content type: its metaobject name, its Shopify type (the "$app:" prefix resolves to this
// app's own namespace), and the schema every stored draft and live copy must pass.
export type Kind<T> = { name: string; type: string; schema: z.ZodType<T> };

export const pageKind: Kind<PageContent> = {
  name: "cms_page",
  type: "$app:cms_page",
  schema: pageContentSchema,
};

export const postKind: Kind<PostContent> = {
  name: "diary_post",
  type: "$app:diary_post",
  schema: postContentSchema,
};

// The homepage is one entry, always at this address. Its copy and hero video live here.
export const HOME_SLUG = "home";

function isHttpsAddress(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export const MAX_REELS = 12;

const videoAddress = z
  .string()
  .trim()
  .max(500, "Keep the video address under 500 characters")
  .refine((value) => value === "" || isHttpsAddress(value), "Use a secure (https) address for the video");

export const MAX_STACKS = 12;
export const MAX_STACK_PIECES = 8;

// A styled picture and the products worn in it, sold together. The picture must be one in Shopify's
// Files, the only place the storefront loads photos from.
export const stackSchema = z.object({
  // Part of the stack's page address.
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  title: z.string().trim().min(1, "Give every stack a name").max(120),
  image: z.object({
    url: z
      .string()
      .max(500)
      .refine((value) => value.startsWith("https://cdn.shopify.com/"), "Upload the stack picture again"),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  productIds: z
    .array(z.string().regex(/^gid:\/\/shopify\/Product\/\d+$/))
    .min(1, "Choose at least one piece for every stack")
    .max(MAX_STACK_PIECES, `Keep each stack to ${MAX_STACK_PIECES} pieces`),
});

export type Stack = z.infer<typeof stackSchema>;

export const homeContentSchema = z.object({
  heroVideo: videoAddress,
  // Collection handles in the order the homepage shows them. A collection not listed follows the listed
  // ones, so a new one still appears without touching this.
  categoryOrder: z.array(z.string().min(1).max(255)).max(100).default([]),
  stacksTitle: z.string().trim().max(120).default(""),
  stacksBody: z.string().trim().max(300).default(""),
  stacks: z
    .array(stackSchema)
    .max(MAX_STACKS, `Keep it to ${MAX_STACKS} stacks`)
    .refine((stacks) => new Set(stacks.map((stack) => stack.id)).size === stacks.length, "Two stacks share an address")
    .default([]),
  // Entries saved before the reels existed have no such fields, so they read as empty.
  reelsTitle: z.string().trim().max(120).default(""),
  reelsBody: z.string().trim().max(300).default(""),
  // Whether to show empty frames while there are no reels. On unless the admin turns it off.
  reelsPlaceholders: z.boolean().default(true),
  reels: z
    .array(videoAddress.min(1, "Remove the empty reel"))
    .max(MAX_REELS, `Keep it to ${MAX_REELS} reels`)
    .default([]),
  heroTitle: z.string().trim().min(1, "Add a hero headline").max(120),
  heroBody: z.string().trim().min(1, "Add the text for the hero pill").max(200),
  collectionsTitle: z.string().trim().min(1, "Add a title for the collections").max(120),
  collectionsBody: z.string().trim().max(300),
  amalfiTitle: z.string().trim().min(1, "Add a title for the Amalfi tile").max(120),
  amalfiBody: z.string().trim().max(300),
  makingTitle: z.string().trim().min(1, "Add a title for the making tile").max(120),
  makingBody: z.string().trim().max(300),
});

export type HomeContent = z.infer<typeof homeContentSchema>;

export const homeKind: Kind<HomeContent> = {
  name: "home_page",
  type: "$app:home_page",
  schema: homeContentSchema,
};

// The shipping charges are one entry too. Its shape is shared with checkout (lib/shipping.ts).
export const SHIPPING_SLUG = "shipping";

export const shippingKind: Kind<ShippingSettings> = {
  name: "store_settings",
  type: "$app:store_settings",
  schema: shippingSettingsSchema,
};

// The wording around the contact form and reviews, a second entry of the same type.
export const FORMS_SLUG = "forms";

export const formsKind: Kind<FormsSettings> = {
  name: "store_settings",
  type: "$app:store_settings",
  schema: formsSettingsSchema,
};

// Roughly 200 words a minute, counted from the text in the body.
export function readingMinutes(body: RichText): number {
  const words = collectText(body).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function collectText(node: unknown): string {
  if (typeof node !== "object" || node === null) return "";
  const record = node as { text?: unknown; content?: unknown };
  const own = typeof record.text === "string" ? record.text : "";
  const children = Array.isArray(record.content) ? record.content.map(collectText).join(" ") : "";
  return `${own} ${children}`;
}
