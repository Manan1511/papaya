import { describe, expect, it } from "vitest";
import type { Cart } from "../shopify/schemas";
import { type ShippingSettings, shippingDefaults } from "../shipping";
import { priceBag } from "./pricing";

const inr = (amount: string) => ({ amount, currencyCode: "INR" });
const free: ShippingSettings = { ...shippingDefaults, standardFee: 0, remoteFee: 0, freeFrom: null };
// Charges for the tests that need some: ₹89, ₹120 for remote places, free from ₹2,999.
const paid: ShippingSettings = { ...shippingDefaults, standardFee: 89, remoteFee: 120, freeFrom: 2999 };

function cart(overrides: {
  subtotal?: string;
  total?: string;
  currency?: string;
  available?: boolean;
  codes?: Cart["discountCodes"];
  lines?: number;
}): Cart {
  const currency = overrides.currency ?? "INR";
  return {
    id: "gid://shopify/Cart/c1-abc",
    checkoutUrl: "https://example.myshopify.com/cart/c/abc",
    totalQuantity: 2,
    cost: {
      subtotalAmount: { amount: overrides.subtotal ?? "2000.00", currencyCode: currency },
      totalAmount: { amount: overrides.total ?? "2000.00", currencyCode: currency },
    },
    discountCodes: overrides.codes ?? [],
    lines: {
      nodes: Array.from({ length: overrides.lines ?? 1 }, (_, i) => ({
        id: `gid://shopify/CartLine/${i}`,
        quantity: 2,
        cost: { totalAmount: inr("1000.00") },
        merchandise: {
          id: `gid://shopify/ProductVariant/${i + 1}`,
          title: "Default Title",
          availableForSale: overrides.available ?? true,
          price: inr("1000.00"),
          image: null,
          product: { handle: "sun-necklace", title: "Sun necklace" },
        },
      })),
    },
  };
}

describe("priceBag", () => {
  it("prices the bag from the cart Shopify holds", () => {
    const result = priceBag(cart({}), free);
    expect(result).toMatchObject({
      ok: true,
      bag: { subtotalPaise: 200000, discountPaise: 0, shippingPaise: 0, totalPaise: 200000, discountCode: "" },
    });
    if (result.ok) expect(result.bag.lines).toEqual([{ variantId: "gid://shopify/ProductVariant/1", quantity: 2 }]);
  });

  it("takes the discount as what Shopify removed from the subtotal, and names the accepted code", () => {
    const result = priceBag(
      cart({ total: "1800.00", codes: [{ code: "SUMMER", applicable: true }] }),
      free,
    );
    expect(result).toMatchObject({ ok: true, bag: { discountPaise: 20000, totalPaise: 180000, discountCode: "SUMMER" } });
  });

  it("ignores a code Shopify did not accept", () => {
    const result = priceBag(cart({ codes: [{ code: "OLD", applicable: false }] }), free);
    expect(result).toMatchObject({ ok: true, bag: { discountCode: "", discountPaise: 0 } });
  });

  it("adds the standard shipping charge", () => {
    const result = priceBag(cart({}), paid);
    expect(result).toMatchObject({ ok: true, bag: { shippingPaise: 8900, totalPaise: 208900 } });
  });

  it("charges the remote rate by state or by the start of the PIN", () => {
    const remote = { ok: true, bag: { shippingPaise: 12000, totalPaise: 212000 } };
    expect(priceBag(cart({}), paid, { state: "AS", pin: "781001" })).toMatchObject(remote);
    const byPin = { ...paid, remotePins: ["1941"] };
    expect(priceBag(cart({}), byPin, { state: "DL", pin: "194101" })).toMatchObject(remote);
    expect(priceBag(cart({}), byPin, { state: "MH", pin: "400001" })).toMatchObject({ ok: true, bag: { shippingPaise: 8900 } });
  });

  it("ships free from the threshold up, remote places included", () => {
    const at = cart({ subtotal: "2999.00", total: "2999.00" });
    expect(priceBag(at, paid, { state: "AS", pin: "781001" })).toMatchObject({
      ok: true,
      bag: { shippingPaise: 0, totalPaise: 299900 },
    });
    expect(priceBag(cart({ subtotal: "2998.99", total: "2998.99" }), paid)).toMatchObject({
      ok: true,
      bag: { shippingPaise: 8900 },
    });
  });

  it("refuses an empty bag", () => {
    expect(priceBag(cart({ lines: 0 }), free)).toMatchObject({ ok: false });
  });

  it("refuses a bag with a sold-out line", () => {
    expect(priceBag(cart({ available: false }), free)).toMatchObject({ ok: false, message: expect.stringContaining("sold out") });
  });

  it("refuses any currency but rupees", () => {
    expect(priceBag(cart({ currency: "USD" }), free)).toMatchObject({ ok: false });
  });

  it("refuses a total under one rupee", () => {
    expect(priceBag(cart({ subtotal: "0.50", total: "0.50" }), free)).toMatchObject({ ok: false });
  });
});
