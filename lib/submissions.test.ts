import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendMessage } from "../app/(store)/contact/actions";
import { sendReview } from "../app/(store)/reviews/actions";
import { getFormsSettings } from "./cms/forms";
import { formsDefaults } from "./forms";
import { resetRateLimits } from "./security/rate-limit";
import { adminRequest } from "./shopify/admin";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-nf-client-connection-ip": "203.0.113.9" }) }));
vi.mock("./cms/forms", () => ({ getFormsSettings: vi.fn() }));
vi.mock("./shopify/admin", () => ({ adminRequest: vi.fn() }));

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const message = { name: "Asha", email: "asha@example.com", subject: "Sizing", message: "What size should I pick?" };
const review = { productId: "gid://shopify/Product/1", rating: "4", title: "", body: "Lovely piece, wears well.", name: "Asha", email: "asha@example.com" };

const written = () =>
  vi.mocked(adminRequest).mock.calls.map(
    ([, , variables]) => (variables as { metaobject: { type: string; fields: { key: string; value: string }[] } }).metaobject,
  );
const fieldsOf = (entry: ReturnType<typeof written>[number]) => Object.fromEntries(entry.fields.map((field) => [field.key, field.value]));

beforeEach(() => {
  vi.resetAllMocks();
  resetRateLimits();
  vi.mocked(getFormsSettings).mockResolvedValue(formsDefaults);
  vi.mocked(adminRequest).mockResolvedValue({ metaobjectCreate: { userErrors: [] } });
});

describe("the public forms", () => {
  it("stores a contact message as unread", async () => {
    expect(await sendMessage({}, form(message))).toEqual({ ok: true });
    const [entry] = written();
    expect(entry.type).toBe("$app:contact_message");
    expect(fieldsOf(entry)).toMatchObject({ name: "Asha", read: "false", created_at: expect.stringMatching(/:\d\dZ$/) });
  });

  it("stores a review as pending, whatever the browser claims, and leaves blank fields out", async () => {
    await sendReview({}, form({ ...review, status: "approved", verified: "true" }));
    const fields = fieldsOf(written()[0]);
    expect(fields).toMatchObject({ status: "pending", verified: "false", rating: "4" });
    expect(fields).not.toHaveProperty("title");
  });

  it("stores nothing from a script that fills the hidden box", async () => {
    expect(await sendMessage({}, form({ ...message, website: "http://spam.example" }))).toEqual({ ok: true });
    expect(adminRequest).not.toHaveBeenCalled();
  });

  it("stops one visitor after three", async () => {
    for (let turn = 0; turn < 3; turn++) await sendMessage({}, form(message));
    expect(await sendMessage({}, form(message))).toMatchObject({ error: expect.stringContaining("try again") });
    expect(adminRequest).toHaveBeenCalledTimes(3);
  });

  it("stores nothing while a form is closed", async () => {
    vi.mocked(getFormsSettings).mockResolvedValue({ ...formsDefaults, reviewsOpen: false });
    expect(await sendReview({}, form(review))).toMatchObject({ error: expect.stringContaining("closed") });
    expect(adminRequest).not.toHaveBeenCalled();
  });
});
