// Shipping charges: what the store ships with until the admin saves its own, and the rules checkout and
// the storefront share. Safe to import from the browser.
import { z } from "zod";
import { formatPrice } from "./format";

const rupees = z.number().int("Use whole rupees").min(0, "A charge can't be negative").max(100_000, "That charge is too high");

export const shippingSettingsSchema = z.object({
  standardFee: rupees,
  remoteFee: rupees,
  // Orders from this subtotal up ship free. Null means there is no free shipping.
  freeFrom: z.number().int("Use whole rupees").min(1, "Use an amount above zero, or leave it empty").max(10_000_000).nullable(),
  // Where the remote charge applies: whole states (checkout's state codes), and PIN codes or the first
  // digits of them.
  remoteStates: z.array(z.string().regex(/^[A-Z]{2}$/)).max(40),
  remotePins: z
    .array(z.string().regex(/^[1-9]\d{2,5}$/, "Each PIN entry needs 3 to 6 digits"))
    .max(500, "Keep it to 500 PIN entries"),
});

export type ShippingSettings = z.infer<typeof shippingSettingsSchema>;

// Shipping is free on every order until the admin sets charges.
export const shippingDefaults: ShippingSettings = {
  standardFee: 0,
  remoteFee: 0,
  freeFrom: null,
  // The north-eastern states, Jammu and Kashmir, Ladakh and the island territories.
  remoteStates: ["AN", "AR", "AS", "JK", "LA", "LD", "ML", "MN", "MZ", "NL", "SK", "TR"],
  remotePins: [],
};

export type Destination = { state: string; pin: string };

export function isRemote(settings: ShippingSettings, { state, pin }: Destination): boolean {
  return settings.remoteStates.includes(state) || settings.remotePins.some((start) => pin.startsWith(start));
}

// The charge in paise. Free shipping is judged on the subtotal, before any discount, and covers remote
// places too. Until the shopper says where the parcel goes, the standard charge is assumed.
export function shippingCharge(settings: ShippingSettings, subtotalPaise: number, destination?: Destination): number {
  if (settings.freeFrom !== null && subtotalPaise >= settings.freeFrom * 100) return 0;
  const remote = destination !== undefined && isRemote(settings, destination);
  return (remote ? settings.remoteFee : settings.standardFee) * 100;
}

// The one-line promise under the buy button, or null when shipping is charged with no free tier.
export function shippingNote(settings: ShippingSettings): string | null {
  if (settings.standardFee === 0 && settings.remoteFee === 0) return "Free shipping on every order.";
  if (settings.freeFrom !== null) {
    return `Free shipping on orders of ${formatPrice({ amount: String(settings.freeFrom), currencyCode: "INR" })} and above.`;
  }
  return null;
}

// How far a subtotal is from free shipping. Null when no threshold is set.
export function freeShippingProgress(subtotal: number, threshold: number | null) {
  if (threshold === null || threshold <= 0) return null;
  return {
    remaining: Math.max(0, threshold - subtotal),
    percent: Math.min(100, Math.round((subtotal / threshold) * 100)),
  };
}
