import type { ReactNode } from "react";
import { SiteFooter } from "../../components/store/site-footer";
import { SiteHeader } from "../../components/store/site-header";
import { fetchCart } from "../../lib/cart/cart";
import { readCartId } from "../../lib/cart/session";
import { getShippingSettings } from "../../lib/cms/shipping";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  // The header shows the bag, so every store page reads the cart. A shopper without a cart
  // costs no Storefront request.
  const cartId = await readCartId();
  const cart = cartId ? await fetchCart(cartId) : null;
  // Only for the bag's free-shipping bar, so a failed read hides the bar and not the page.
  const freeFrom = await getShippingSettings().then((settings) => settings.freeFrom, () => null);

  return (
    <>
      <SiteHeader cart={cart} freeFrom={freeFrom} />
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
