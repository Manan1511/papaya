import { type NextRequest, NextResponse } from "next/server";
import { getCustomerConfig, LOGOUT_RETURN_URL, signInEndpoints } from "../../../../lib/customer/oauth";
import { endSession } from "../../../../lib/customer/session";

// Signs out here and at Shopify. A POST, so another site's link can't sign a shopper out.
export async function POST(request: NextRequest) {
  const home = new URL("/account", request.url);
  const config = getCustomerConfig();
  if (!config) return NextResponse.redirect(home, 303);

  const idToken = await endSession(config);
  if (!idToken) return NextResponse.redirect(home, 303);

  try {
    const url = new URL((await signInEndpoints(config)).end_session_endpoint);
    url.search = new URLSearchParams({ id_token_hint: idToken, post_logout_redirect_uri: LOGOUT_RETURN_URL }).toString();
    return NextResponse.redirect(url, 303);
  } catch (error) {
    console.error("Signing out at Shopify failed", error instanceof Error ? error.message : error);
    return NextResponse.redirect(home, 303);
  }
}
