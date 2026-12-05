import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Button, buttonClass } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Chip } from "../../../components/ui/chip";
import { Container } from "../../../components/ui/container";
import { type Account, type AccountOrder, getAccount, orderStatus } from "../../../lib/customer/account";
import { getCustomerConfig } from "../../../lib/customer/oauth";
import { readSession } from "../../../lib/customer/session";
import { formatDateTime, formatPrice } from "../../../lib/format";

export const metadata: Metadata = { title: "Account", robots: { index: false, follow: false } };

const problems: Record<string, string> = {
  signin: "We couldn't sign you in. Please try again.",
  expired: "Your sign-in has run out. Please sign in again.",
};

function OrderCard({ order }: { order: AccountOrder }) {
  const tracking = order.fulfillments.nodes.flatMap((one) => one.trackingInformation);
  const status = orderStatus(order);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-headline text-body-lg font-bold text-on-surface">Order {order.name}</h3>
        <Chip tone={status === "Shipped" ? "secondary" : "tertiary"}>{status}</Chip>
      </div>
      <p className="font-body text-body-md text-on-surface-variant">
        {formatDateTime(order.processedAt)} · {formatPrice(order.totalPrice)}
      </p>
      <ul className="space-y-2">
        {order.lineItems.nodes.map((item, position) => (
          <li key={position} className="flex items-center gap-3 font-body text-body-md text-on-surface">
            <span className="relative size-14 shrink-0 overflow-hidden rounded bg-surface-container">
              {item.image && <Image src={item.image.url} alt="" fill sizes="56px" className="object-contain" />}
            </span>
            {item.name} × {item.quantity}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-4 font-label text-label-md">
        <a href={order.statusPageUrl} className="link-underline text-secondary">
          Order details
        </a>
        {tracking.map(
          (one, position) =>
            one.url?.startsWith("https://") && (
              <a key={position} href={one.url} target="_blank" rel="noopener" className="link-underline text-secondary">
                Track {one.company ?? "parcel"} {one.number}
              </a>
            ),
        )}
      </div>
    </Card>
  );
}

function SignedIn({ account }: { account: Account | null }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-body text-body-lg text-on-surface-variant">
          {account?.firstName ? `Hi ${account.firstName}. ` : ""}
          {account?.emailAddress?.emailAddress && `Signed in as ${account.emailAddress.emailAddress}.`}
        </p>
        <form method="post" action="/account/logout">
          <Button type="submit" variant="outlined">
            Sign out
          </Button>
        </form>
      </div>
      {account ? (
        <section aria-labelledby="orders" className="space-y-4">
          <h2 id="orders" className="font-headline text-headline-md text-on-surface">
            Your orders
          </h2>
          {account.orders.nodes.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">
              No orders yet. Orders placed with this email address appear here.
            </p>
          ) : (
            account.orders.nodes.map((order) => <OrderCard key={order.id} order={order} />)
          )}
        </section>
      ) : (
        <p role="alert" className="rounded-lg bg-surface-container-low p-4 font-body text-body-md text-on-surface">
          We couldn't load your orders just now. Please try again in a little while.
        </p>
      )}
    </>
  );
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const config = getCustomerConfig();
  const session = config ? await readSession(config) : null;
  if (session?.state === "expired") redirect("/account/refresh");

  const account =
    config && session?.state === "signed-in"
      ? await getAccount(config, session.accessToken).catch((failure) => {
          console.error("Loading an account failed", failure instanceof Error ? failure.message : failure);
          return null;
        })
      : null;

  return (
    <Container className="max-w-3xl space-y-lg py-lg">
      <h1 className="font-headline text-headline-xl text-on-surface">Your account</h1>
      {error && problems[error] && (
        <p role="alert" className="rounded-lg bg-surface-container-low p-4 font-body text-body-md text-on-surface">
          {problems[error]}
        </p>
      )}

      {session?.state === "signed-in" ? (
        <SignedIn account={account} />
      ) : (
        <Card className="flex flex-col items-start gap-4">
          {config ? (
            <>
              <p className="font-body text-body-lg text-on-surface-variant">
                Sign in or sign up with your email. We send you a one-time code, so there's no password to remember.
              </p>
              {/* A plain link: this address redirects to Shopify and must not be fetched ahead of a click. */}
              <a href="/account/login" className={buttonClass()}>
                Sign in or sign up
              </a>
            </>
          ) : (
            <p className="font-body text-body-lg text-on-surface-variant">Sign-in isn't open yet.</p>
          )}
        </Card>
      )}
    </Container>
  );
}
