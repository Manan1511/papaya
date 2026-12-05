import "server-only";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { Review } from "./forms";
import { clientAddress, hit } from "./security/rate-limit";
import { adminRequest } from "./shopify/admin";

// Contact messages and reviews are Shopify metaobjects of the app's own types (scripts/setup-metaobjects.mjs),
// closed to the Storefront API. Everything here goes through the Admin API on the server.

export const REVIEWS_TAG = "reviews";

const TEN_MINUTES = 10 * 60_000;

// Both forms are open to anyone, so each visitor, and each server as a whole, may only send so much.
export async function maySubmit(form: "contact" | "review"): Promise<boolean> {
  const visitor = hit(`${form}:${clientAddress(await headers())}`, { limit: 3, windowMs: TEN_MINUTES });
  return visitor.allowed && hit(`${form}:all`, { limit: 60, windowMs: TEN_MINUTES }).allowed;
}

const errors = z.array(z.object({ message: z.string() }));

async function create(type: string, fields: Record<string, string>): Promise<void> {
  const result = await adminRequest(
    `mutation ($metaobject: MetaobjectCreateInput!) { metaobjectCreate(metaobject: $metaobject) { userErrors { message } } }`,
    z.object({ metaobjectCreate: z.object({ userErrors: errors }) }),
    {
      metaobject: {
        type,
        // Shopify refuses empty values, so blank fields are left out.
        fields: Object.entries(fields)
          .filter(([, value]) => value !== "")
          .map(([key, value]) => ({ key, value })),
      },
    },
    "no-store",
  );
  const [first] = result.metaobjectCreate.userErrors;
  if (first) throw new Error(`Couldn't store the ${type}: ${first.message}`);
}

const node = z.object({
  id: z.string(),
  fields: z.array(
    z.object({
      key: z.string(),
      value: z.string().nullable(),
      reference: z.object({ id: z.string().optional(), title: z.string().optional(), handle: z.string().optional() }).nullable(),
    }),
  ),
});

const page = z.object({
  metaobjects: z.object({
    nodes: z.array(node),
    pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
  }),
});

const LIST = `query ($type: String!, $after: String) {
  metaobjects(type: $type, first: 250, after: $after, reverse: true) {
    nodes { id fields { key value reference { ... on Product { id title handle } } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

// Newest first. Ten pages is 2,500 entries, far past what this store expects.
async function list(type: string, cache: "no-store" | { tags: string[] }) {
  const all: z.infer<typeof node>[] = [];
  let after: string | null = null;
  for (let turn = 0; turn < 10; turn++) {
    const { metaobjects }: z.infer<typeof page> = await adminRequest(LIST, page, { type, after }, cache);
    all.push(...metaobjects.nodes);
    if (!metaobjects.pageInfo.hasNextPage) break;
    after = metaobjects.pageInfo.endCursor;
  }
  return all.map((entry) => {
    const byKey = new Map(entry.fields.map((field) => [field.key, field]));
    return { id: entry.id, value: (key: string) => byKey.get(key)?.value ?? "", reference: (key: string) => byKey.get(key)?.reference };
  });
}

async function update(id: string, key: string, value: string): Promise<void> {
  await adminRequest(
    `mutation ($id: ID!, $metaobject: MetaobjectUpdateInput!) { metaobjectUpdate(id: $id, metaobject: $metaobject) { userErrors { message } } }`,
    z.object({ metaobjectUpdate: z.object({ userErrors: errors }) }),
    { id, metaobject: { fields: [{ key, value }] } },
    "no-store",
  );
}

// Only for entries this module listed: the caller checks the id belongs to a review or a message.
export async function remove(id: string): Promise<void> {
  await adminRequest(
    `mutation ($id: ID!) { metaobjectDelete(id: $id) { userErrors { message } } }`,
    z.object({ metaobjectDelete: z.object({ userErrors: errors }) }),
    { id },
    "no-store",
  );
}

// Shopify's date fields take whole seconds.
const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

const MESSAGE = "$app:contact_message";
const REVIEW = "$app:review";

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
};

export const saveMessage = (input: { name: string; email: string; subject: string; message: string }) =>
  create(MESSAGE, { ...input, read: "false", created_at: now() });

export async function listMessages(): Promise<ContactMessage[]> {
  return (await list(MESSAGE, "no-store")).map((entry) => ({
    id: entry.id,
    name: entry.value("name"),
    email: entry.value("email"),
    subject: entry.value("subject"),
    message: entry.value("message"),
    read: entry.value("read") === "true",
    createdAt: entry.value("created_at"),
  }));
}

export const setMessageRead = (id: string, read: boolean) => update(id, "read", String(read));

export const saveReview = (input: { productId: string; rating: number; title: string; body: string; name: string; email: string }) =>
  create(REVIEW, {
    product: input.productId,
    rating: String(input.rating),
    title: input.title,
    body: input.body,
    name: input.name,
    email: input.email,
    verified: "false",
    status: "pending",
    created_at: now(),
  });

export type ReviewStatus = "pending" | "approved" | "rejected";
export type ModeratedReview = Review & { status: ReviewStatus; email: string };

function toReview(entry: Awaited<ReturnType<typeof list>>[number]): Review {
  const product = entry.reference("product");
  return {
    id: entry.id,
    name: entry.value("name"),
    rating: Number(entry.value("rating")),
    title: entry.value("title"),
    body: entry.value("body"),
    verified: entry.value("verified") === "true",
    createdAt: entry.value("created_at"),
    product: product?.id && product.title && product.handle ? { id: product.id, title: product.title, handle: product.handle } : null,
  };
}

// For the admin: every review, with the email address.
export async function listAllReviews(): Promise<ModeratedReview[]> {
  return (await list(REVIEW, "no-store")).map((entry) => {
    const status = entry.value("status");
    return {
      ...toReview(entry),
      email: entry.value("email"),
      status: status === "approved" || status === "rejected" ? status : "pending",
    };
  });
}

// For the storefront: approved reviews only, and never the email address. The pages still render if
// they can't be read.
export async function getApprovedReviews(): Promise<Review[]> {
  try {
    const entries = await list(REVIEW, { tags: [REVIEWS_TAG] });
    return entries.filter((entry) => entry.value("status") === "approved").map(toReview);
  } catch (error) {
    // Next's own signals (such as "render this page per request") must not be swallowed.
    unstable_rethrow(error);
    console.error("Reading reviews failed", error instanceof Error ? error.message : error);
    return [];
  }
}

export const setReviewStatus = (id: string, status: ReviewStatus) => update(id, "status", status);
