import "server-only";
import { type ShippingSettings, shippingDefaults } from "../shipping";
import { createEntry, getDraftBySlug, getPublished, type StoredEntry } from "./entries";
import { SHIPPING_SLUG, shippingKind } from "./model";

// What shoppers are charged: the saved settings, or the shipped ones until the admin saves any. A failed
// read is not hidden here, so checkout never charges from the wrong numbers.
export async function getShippingSettings(): Promise<ShippingSettings> {
  const live = await getPublished(shippingKind, SHIPPING_SLUG);
  return live?.content ?? shippingDefaults;
}

// The admin edits one entry. The first visit creates it from the shipped settings.
export async function ensureShippingEntry(): Promise<StoredEntry<ShippingSettings>> {
  const existing = await getDraftBySlug(shippingKind, SHIPPING_SLUG);
  if (existing) return existing;

  await createEntry(shippingKind, { slug: SHIPPING_SLUG, content: shippingDefaults });
  const created = await getDraftBySlug(shippingKind, SHIPPING_SLUG);
  if (!created) throw new Error("The shipping settings couldn't be created");
  return created;
}
