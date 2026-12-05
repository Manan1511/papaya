import "server-only";
import { z } from "zod";
import { type CustomerConfig, customerApiUrl, USER_AGENT } from "./oauth";

// The signed-in shopper's name and recent orders. Never cached: it belongs to one person.
const ACCOUNT_QUERY = `query Account {
  customer {
    firstName
    emailAddress { emailAddress }
    orders(first: 20, sortKey: PROCESSED_AT, reverse: true) {
      nodes {
        id
        name
        processedAt
        cancelledAt
        financialStatus
        fulfillmentStatus
        totalPrice { amount currencyCode }
        statusPageUrl
        lineItems(first: 20) { nodes { name quantity image { url } } }
        fulfillments(first: 5) { nodes { trackingInformation { company number url } } }
      }
    }
  }
}`;

const order = z.object({
  id: z.string(),
  name: z.string(),
  processedAt: z.string(),
  cancelledAt: z.string().nullable(),
  financialStatus: z.string().nullable(),
  fulfillmentStatus: z.string(),
  totalPrice: z.object({ amount: z.string(), currencyCode: z.string() }),
  statusPageUrl: z.string(),
  lineItems: z.object({
    nodes: z.array(z.object({ name: z.string(), quantity: z.number(), image: z.object({ url: z.string() }).nullable() })),
  }),
  fulfillments: z.object({
    nodes: z.array(
      z.object({
        trackingInformation: z.array(
          z.object({ company: z.string().nullable(), number: z.string().nullable(), url: z.string().nullable() }),
        ),
      }),
    ),
  }),
});

const response = z.object({
  data: z.object({
    customer: z.object({
      firstName: z.string().nullable(),
      emailAddress: z.object({ emailAddress: z.string().nullable() }).nullable(),
      orders: z.object({ nodes: z.array(order) }),
    }),
  }),
});

export type Account = z.infer<typeof response>["data"]["customer"];
export type AccountOrder = z.infer<typeof order>;

export async function getAccount(config: CustomerConfig, accessToken: string): Promise<Account> {
  const result = await fetch(await customerApiUrl(config), {
    method: "POST",
    // The Customer Account API takes the token as it is, without "Bearer".
    headers: { "Content-Type": "application/json", Authorization: accessToken, "User-Agent": USER_AGENT },
    body: JSON.stringify({ query: ACCOUNT_QUERY }),
    cache: "no-store",
  });
  if (!result.ok) throw new Error(`Customer Account API responded ${result.status}`);

  const body = (await result.json()) as { errors?: { message: string }[] };
  if (body.errors?.length) throw new Error(`Customer Account API: ${body.errors.map((error) => error.message).join("; ")}`);
  return response.parse(body).data.customer;
}

// Where an order stands, in the shopper's words.
export function orderStatus(order: Pick<AccountOrder, "cancelledAt" | "financialStatus" | "fulfillmentStatus">): string {
  if (order.cancelledAt) return "Cancelled";
  if (order.financialStatus === "REFUNDED") return "Refunded";
  if (order.fulfillmentStatus === "FULFILLED") return "Shipped";
  if (order.fulfillmentStatus === "PARTIALLY_FULFILLED") return "Partly shipped";
  return "Being prepared";
}
