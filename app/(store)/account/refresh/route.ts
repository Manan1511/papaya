import { redirect } from "next/navigation";
import { getCustomerConfig, refreshTokens } from "../../../../lib/customer/oauth";
import { endSession, readSession, saveTokens } from "../../../../lib/customer/session";

// Renews a run-out sign-in. A page can't write cookies, so the account page passes through here.
export async function GET() {
  const config = getCustomerConfig();
  if (!config) redirect("/account");

  const session = await readSession(config);
  if (session.state !== "expired") redirect("/account");

  let target = "/account";
  try {
    await saveTokens(config, await refreshTokens(config, session.refreshToken));
  } catch (error) {
    console.error("Renewing a sign-in failed", error instanceof Error ? error.message : error);
    await endSession(config);
    target = "/account?error=expired";
  }
  redirect(target);
}
