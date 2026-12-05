import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { authorizeUrl, getCustomerConfig, signInEndpoints } from "../../../../lib/customer/oauth";
import { rememberSignIn } from "../../../../lib/customer/session";

// Sends the shopper to Shopify's sign-in page, remembering what to expect when they come back.
export async function GET() {
  const config = getCustomerConfig();
  if (!config) redirect("/account");

  let target: string;
  try {
    const { authorization_endpoint } = await signInEndpoints(config);
    const ids = { state: randomBytes(32).toString("base64url"), nonce: randomBytes(32).toString("base64url") };
    await rememberSignIn(config, ids);
    target = authorizeUrl(authorization_endpoint, config, ids);
  } catch (error) {
    console.error("Starting sign-in failed", error instanceof Error ? error.message : error);
    target = "/account?error=signin";
  }
  redirect(target);
}
