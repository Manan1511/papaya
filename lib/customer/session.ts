import "server-only";
import { getIronSession, type IronSession } from "iron-session";
import { cookies } from "next/headers";
import type { CustomerConfig, Tokens } from "./oauth";

// A signed-in shopper's tokens, sealed in cookies the browser can't read or change. They are split
// over two cookies because together they can pass a browser's 4 KB limit for one.
const SESSION_COOKIE = "papaya_customer";
const ID_COOKIE = "papaya_customer_id";
const SIGN_IN_COOKIE = "papaya_signin";

const SESSION_SECONDS = 30 * 24 * 60 * 60;
// Renewed a little early, so a token doesn't run out between the check and the call that uses it.
const EARLY_MS = 60_000;

type Session = { accessToken?: string; refreshToken?: string; expiresAt?: number };
type Identity = { idToken?: string };

const options = (config: CustomerConfig, cookieName: string, ttl: number) => ({
  password: config.sessionSecret,
  cookieName,
  ttl,
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Lax, not strict: coming back from Shopify's sign-in page is a visit from another site.
    sameSite: "lax" as const,
    path: "/",
  },
});

const open = async <T extends object>(config: CustomerConfig, name: string, ttl = SESSION_SECONDS): Promise<IronSession<T>> =>
  getIronSession<T>(await cookies(), options(config, name, ttl));

// Cookies can only be written from a route handler or a server action.
export async function saveTokens(config: CustomerConfig, tokens: Tokens): Promise<void> {
  const session = await open<Session>(config, SESSION_COOKIE);
  session.accessToken = tokens.access_token;
  session.refreshToken = tokens.refresh_token ?? session.refreshToken;
  session.expiresAt = Date.now() + tokens.expires_in * 1000;
  await session.save();

  if (tokens.id_token) {
    const identity = await open<Identity>(config, ID_COOKIE);
    identity.idToken = tokens.id_token;
    await identity.save();
  }
}

export type CustomerSession =
  | { state: "signed-out" }
  | { state: "expired"; refreshToken: string }
  | { state: "signed-in"; accessToken: string };

export async function readSession(config: CustomerConfig): Promise<CustomerSession> {
  const { accessToken, refreshToken, expiresAt } = await open<Session>(config, SESSION_COOKIE);
  if (accessToken && expiresAt && expiresAt - EARLY_MS > Date.now()) return { state: "signed-in", accessToken };
  return refreshToken ? { state: "expired", refreshToken } : { state: "signed-out" };
}

// Forgets the shopper and returns the id token Shopify wants when ending its own session too.
export async function endSession(config: CustomerConfig): Promise<string | undefined> {
  const identity = await open<Identity>(config, ID_COOKIE);
  const { idToken } = identity;
  identity.destroy();
  (await open<Session>(config, SESSION_COOKIE)).destroy();
  return idToken;
}

type SignIn = { state?: string; nonce?: string };

// What this browser sent to Shopify, kept for ten minutes to check what comes back.
export async function rememberSignIn(config: CustomerConfig, ids: { state: string; nonce: string }): Promise<void> {
  const pending = await open<SignIn>(config, SIGN_IN_COOKIE, 600);
  pending.state = ids.state;
  pending.nonce = ids.nonce;
  await pending.save();
}

export async function takeSignIn(config: CustomerConfig): Promise<{ state: string; nonce: string } | null> {
  const pending = await open<SignIn>(config, SIGN_IN_COOKIE, 600);
  const { state, nonce } = pending;
  pending.destroy();
  return state && nonce ? { state, nonce } : null;
}
