import "server-only";
import { z } from "zod";
import { SITE_URL } from "../content/site";

// Sign-in through Shopify's Customer Account API, as a confidential client: Shopify shows the sign-in
// page and emails the one-time code, and this server swaps the code it gets back for tokens. The same
// step creates an account for a new email address, so there is no separate sign-up.

export type CustomerConfig = { clientId: string; clientSecret: string; storeDomain: string; sessionSecret: string };

const env = z.object({
  SHOPIFY_CUSTOMER_CLIENT_ID: z.string().min(1),
  SHOPIFY_CUSTOMER_CLIENT_SECRET: z.string().min(1),
  SHOPIFY_STORE_DOMAIN: z.string().regex(/^[a-z0-9-]+\.myshopify\.com$/),
  SESSION_SECRET: z.string().min(32),
});

// Null until every value is set. The store works without accounts.
export function getCustomerConfig(): CustomerConfig | null {
  const parsed = env.safeParse(process.env);
  if (!parsed.success) return null;
  return {
    clientId: parsed.data.SHOPIFY_CUSTOMER_CLIENT_ID,
    clientSecret: parsed.data.SHOPIFY_CUSTOMER_CLIENT_SECRET,
    storeDomain: parsed.data.SHOPIFY_STORE_DOMAIN,
    sessionSecret: parsed.data.SESSION_SECRET,
  };
}

// These two must match the addresses entered under the Headless channel's Customer Account API settings.
export const CALLBACK_URL = `${SITE_URL}/account/callback`;
export const LOGOUT_RETURN_URL = `${SITE_URL}/account`;

// Shopify turns away token and API calls that don't name a client.
export const USER_AGENT = "PapayaStorefront/1.0";

const httpsUrl = z.url().startsWith("https://");

const endpoints = z.object({
  authorization_endpoint: httpsUrl,
  token_endpoint: httpsUrl,
  end_session_endpoint: httpsUrl,
});
const apiEndpoints = z.object({ graphql_api: httpsUrl });

async function discover<T>(config: CustomerConfig, name: string, schema: z.ZodType<T>): Promise<T> {
  const response = await fetch(`https://${config.storeDomain}/.well-known/${name}`, {
    headers: { "User-Agent": USER_AGENT },
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`Shopify discovery ${name} responded ${response.status}`);
  return schema.parse(await response.json());
}

// Shopify publishes where to send people, so no shop number is written into the code.
export const signInEndpoints = (config: CustomerConfig) => discover(config, "openid-configuration", endpoints);
export const customerApiUrl = async (config: CustomerConfig) =>
  (await discover(config, "customer-account-api", apiEndpoints)).graphql_api;

export function authorizeUrl(endpoint: string, config: CustomerConfig, ids: { state: string; nonce: string }): string {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    scope: "openid email customer-account-api:full",
    client_id: config.clientId,
    response_type: "code",
    redirect_uri: CALLBACK_URL,
    state: ids.state,
    nonce: ids.nonce,
  }).toString();
  return url.toString();
}

const tokenResponse = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  refresh_token: z.string().min(1).optional(),
  id_token: z.string().min(1).optional(),
});

export type Tokens = z.infer<typeof tokenResponse>;

async function requestTokens(config: CustomerConfig, fields: Record<string, string>): Promise<Tokens> {
  const { token_endpoint } = await signInEndpoints(config);
  const response = await fetch(token_endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64")}`,
      "User-Agent": USER_AGENT,
    },
    body: new URLSearchParams({ client_id: config.clientId, ...fields }),
    cache: "no-store",
  });
  // The body of a failure can echo what was sent, so only the status is reported.
  if (!response.ok) throw new Error(`Shopify token request responded ${response.status}`);
  return tokenResponse.parse(await response.json());
}

export const exchangeCode = (config: CustomerConfig, code: string) =>
  requestTokens(config, { grant_type: "authorization_code", code, redirect_uri: CALLBACK_URL });

export const refreshTokens = (config: CustomerConfig, refreshToken: string) =>
  requestTokens(config, { grant_type: "refresh_token", refresh_token: refreshToken });

// The nonce inside an id token. The token comes straight from Shopify's token endpoint over TLS, so
// its signature isn't checked again; the nonce ties it to the sign-in this browser started.
export function nonceOf(idToken: string): string | null {
  try {
    const claims = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8")) as { nonce?: unknown };
    return typeof claims.nonce === "string" ? claims.nonce : null;
  } catch {
    return null;
  }
}
