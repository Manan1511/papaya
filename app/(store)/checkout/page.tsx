import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutView } from "../../../components/store/checkout-view";
import { Container } from "../../../components/ui/container";
import { fetchCart } from "../../../lib/cart/cart";
import { readCartId } from "../../../lib/cart/session";
import { priceBag } from "../../../lib/checkout/pricing";
import { getShippingSettings } from "../../../lib/cms/shipping";
import { formatPrice } from "../../../lib/format";
import { getRazorpayConfig } from "../../../lib/payments/config";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

// Delivery details and payment. The bag is read from Shopify here, and priced again on the server
// when the shopper pays, so nothing on this page can change what they are charged.
export default async function CheckoutPage() {
  const cartId = await readCartId();
  const cart = cartId ? await fetchCart(cartId) : null;
  if (!cart || cart.lines.nodes.length === 0) redirect("/cart");

  const settings = await getShippingSettings();
  const priced = priceBag(cart, settings);
  const ready = getRazorpayConfig() !== null;
  const items = (
    <ul className="flex flex-col divide-y divide-outline-variant/40">
      {cart.lines.nodes.map((line) => (
        <li key={line.id} className="flex gap-3 py-3">
          <div className="relative size-14 shrink-0 overflow-hidden rounded bg-surface-container">
            {line.merchandise.image && (
              <Image
                src={line.merchandise.image.url}
                alt={line.merchandise.image.altText ?? line.merchandise.product.title}
                width={line.merchandise.image.width ?? 120}
                height={line.merchandise.image.height ?? 120}
                className="h-full w-full object-contain"
              />
            )}
          </div>
          <div className="flex flex-1 justify-between gap-2 font-body text-body-md text-on-surface">
            <div>
              <p>{line.merchandise.product.title}</p>
              <p className="text-label-md text-on-surface-variant">
                {line.merchandise.title !== "Default Title" && `${line.merchandise.title} · `}Qty {line.quantity}
              </p>
            </div>
            <p>{formatPrice(line.cost.totalAmount)}</p>
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <Container className="space-y-lg py-lg">
      <h1 className="font-headline text-headline-lg text-on-surface">Checkout</h1>

      {priced.ok ? (
        <CheckoutView bag={priced.bag} settings={settings} ready={ready} items={items} />
      ) : (
        <p role="alert" className="rounded-lg bg-surface-container-low p-4 font-body text-body-md text-on-surface">
          {priced.message}{" "}
          <Link href="/cart" className="link-underline font-label text-label-md text-secondary">
            Back to your bag
          </Link>
        </p>
      )}

      <Link href="/cart" className="link-underline inline-block font-label text-label-md text-secondary">
        Back to your bag
      </Link>
    </Container>
  );
}
