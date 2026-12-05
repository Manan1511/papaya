import { describe, expect, it, vi } from "vitest";
import { orderStatus } from "./account";
import { authorizeUrl, CALLBACK_URL, getCustomerConfig, nonceOf } from "./oauth";

vi.mock("server-only", () => ({}));

const config = { clientId: "client-1", clientSecret: "secret", storeDomain: "shop.myshopify.com", sessionSecret: "x".repeat(32) };

describe("customer sign-in", () => {
  it("sends the shopper to Shopify with the registered callback and no secret", () => {
    const url = new URL(authorizeUrl("https://shopify.com/authentication/1/oauth/authorize", config, { state: "s1", nonce: "n1" }));
    expect(Object.fromEntries(url.searchParams)).toEqual({
      scope: "openid email customer-account-api:full",
      client_id: "client-1",
      response_type: "code",
      redirect_uri: CALLBACK_URL,
      state: "s1",
      nonce: "n1",
    });
    expect(CALLBACK_URL).toBe("https://papaya.buzz/account/callback");
    expect(url.toString()).not.toContain("secret");
  });

  it("reads the nonce from an id token, and nothing from a broken one", () => {
    const claims = Buffer.from(JSON.stringify({ nonce: "n1" })).toString("base64url");
    expect(nonceOf(`header.${claims}.signature`)).toBe("n1");
    expect(nonceOf("not-a-token")).toBeNull();
  });

  it("stays off until every value is set", () => {
    vi.stubEnv("SHOPIFY_CUSTOMER_CLIENT_ID", "");
    expect(getCustomerConfig()).toBeNull();
    vi.unstubAllEnvs();
  });
});

describe("orderStatus", () => {
  const order = { cancelledAt: null, financialStatus: "PAID", fulfillmentStatus: "UNFULFILLED" };

  it("describes where an order stands", () => {
    expect(orderStatus(order)).toBe("Being prepared");
    expect(orderStatus({ ...order, fulfillmentStatus: "FULFILLED" })).toBe("Shipped");
    expect(orderStatus({ ...order, financialStatus: "REFUNDED" })).toBe("Refunded");
    expect(orderStatus({ ...order, cancelledAt: "2026-12-01T00:00:00Z", fulfillmentStatus: "FULFILLED" })).toBe("Cancelled");
  });
});
