import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { exchangeCode, getCustomerConfig, nonceOf } from "../../../../lib/customer/oauth";
import { saveTokens, takeSignIn } from "../../../../lib/customer/session";

// Where Shopify sends the shopper back. A code is only accepted for a sign-in this browser started.
export async function GET(request: NextRequest) {
  const config = getCustomerConfig();
  if (!config) redirect("/account");

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expected = await takeSignIn(config);
  if (!code || !expected || state !== expected.state) redirect("/account?error=signin");

  let target = "/account";
  try {
    const tokens = await exchangeCode(config, code);
    if (!tokens.id_token || nonceOf(tokens.id_token) !== expected.nonce) throw new Error("The sign-in didn't match");
    await saveTokens(config, tokens);
  } catch (error) {
    console.error("Finishing sign-in failed", error instanceof Error ? error.message : error);
    target = "/account?error=signin";
  }
  redirect(target);
}
