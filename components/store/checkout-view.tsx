"use client";

import { type ReactNode, useState } from "react";
import type { PricedBag } from "../../lib/checkout/pricing";
import { formatPrice } from "../../lib/format";
import { fromPaise } from "../../lib/payments/money";
import { type Destination, shippingCharge, type ShippingSettings } from "../../lib/shipping";
import { CheckoutForm } from "./checkout-form";

const rupees = (paise: number) => formatPrice({ amount: fromPaise(paise), currencyCode: "INR" });

// The delivery form beside the order summary. The shipping line and total follow the state and PIN as
// the shopper enters them. These are for show: the server works the charge out again when they pay.
export function CheckoutView({
  bag,
  settings,
  ready,
  items,
}: {
  bag: PricedBag;
  settings: ShippingSettings;
  ready: boolean;
  items: ReactNode;
}) {
  const [destination, setDestination] = useState<Destination>({ state: "", pin: "" });
  const shippingPaise = shippingCharge(settings, bag.subtotalPaise, destination);
  const totalPaise = bag.totalPaise - bag.shippingPaise + shippingPaise;

  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_22rem] md:items-start">
      <section aria-label="Delivery and payment">
        {ready ? (
          <CheckoutForm totalLabel={rupees(totalPaise)} onDestinationChange={setDestination} />
        ) : (
          <p role="status" className="rounded-lg bg-surface-container-low p-4 font-body text-body-md text-on-surface">
            Online payments aren't open yet. Please check back soon.
          </p>
        )}
      </section>

      <aside className="rounded-lg bg-surface-container-low p-6 md:sticky md:top-28">
        <h2 className="mb-4 font-headline text-headline-md text-on-surface">Your order</h2>
        {items}
        <dl
          aria-live="polite"
          className="mt-4 flex flex-col gap-2 border-t border-outline-variant/40 pt-4 font-body text-body-md text-on-surface"
        >
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{rupees(bag.subtotalPaise)}</dd>
          </div>
          {bag.discountPaise > 0 && (
            <div className="flex justify-between">
              <dt>Discount{bag.discountCode && ` (${bag.discountCode})`}</dt>
              <dd>−{rupees(bag.discountPaise)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>{shippingPaise === 0 ? "Free" : rupees(shippingPaise)}</dd>
          </div>
          <div className="flex justify-between border-t border-outline-variant/40 pt-2 font-bold">
            <dt>Total</dt>
            <dd>{rupees(totalPaise)}</dd>
          </div>
        </dl>
        {shippingPaise > 0 && settings.remoteFee !== settings.standardFee && (
          <p className="mt-2 font-body text-label-md text-on-surface-variant">
            Remote locations ship for {rupees(settings.remoteFee * 100)}. The total updates once you enter your state and
            PIN code.
          </p>
        )}
      </aside>
    </div>
  );
}
