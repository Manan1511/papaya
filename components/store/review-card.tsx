import Link from "next/link";
import type { Review } from "../../lib/forms";
import { Chip } from "../ui/chip";
import { Icon } from "../ui/icon";

export function Stars({ rating }: { rating: number }) {
  return (
    <div role="img" aria-label={`Rated ${rating} out of 5`} className="flex gap-1 text-primary-container">
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon key={star} name="star" filled={star <= Math.round(rating)} className="text-[20px]" />
      ))}
    </div>
  );
}

// `showProduct` names and links the product, for lists that mix several.
export function ReviewCard({ review, showProduct = false }: { review: Review; showProduct?: boolean }) {
  return (
    <article className="flex h-full flex-col gap-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-6 shadow-sm">
      <Stars rating={review.rating} />
      {review.title && <h3 className="font-headline text-headline-md text-on-surface">{review.title}</h3>}
      <p className="whitespace-pre-line font-body text-body-md text-on-surface-variant">{review.body}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <p className="font-label text-label-md text-on-surface">{review.name}</p>
        {review.verified && <Chip tone="secondary">Verified buyer</Chip>}
      </div>
      {showProduct && review.product && (
        <p className="font-body text-label-md text-on-surface-variant">
          On{" "}
          <Link href={`/products/${review.product.handle}`} className="link-underline text-secondary">
            {review.product.title}
          </Link>
        </p>
      )}
    </article>
  );
}
