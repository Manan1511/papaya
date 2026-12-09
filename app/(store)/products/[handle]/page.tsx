import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToBagForm } from "../../../../components/store/add-to-bag-form";
import { ProductCard } from "../../../../components/store/product-card";
import { InfoDropdowns } from "../../../../components/store/info-dropdowns";
import { ProductGallery } from "../../../../components/store/product-gallery";
import { ReviewCard, Stars } from "../../../../components/store/review-card";
import { ReviewDialog } from "../../../../components/store/review-dialog";
import { Container } from "../../../../components/ui/container";
import { Grid } from "../../../../components/ui/grid";
import { formatPrice } from "../../../../lib/format";
import { getFormsSettings } from "../../../../lib/cms/forms";
import { getShippingSettings } from "../../../../lib/cms/shipping";
import { SITE_NAME, SITE_URL } from "../../../../lib/content/site";
import { averageRating } from "../../../../lib/forms";
import { shippingNote } from "../../../../lib/shipping";
import { getApprovedReviews } from "../../../../lib/submissions";
import { getProduct, getProductAttributes } from "../../../../lib/shopify/catalog";
import { galleryItems } from "../../../../lib/shopify/gallery";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return {};
  return {
    title: product.title,
    description:
      product.description.slice(0, 160) ||
      `${product.title}${product.productType ? `, from Papaya's ${product.productType.toLowerCase()}` : ""}. Handcrafted jewellery shipped across India.`,
    alternates: { canonical: `/products/${encodeURIComponent(handle)}` },
    openGraph: product.featuredImage ? { images: [{ url: product.featuredImage.url }] } : undefined,
  };
}

export default async function ProductPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) notFound();

  const collection = product.collections.nodes[0];
  const items = galleryItems(product.media.nodes, product.featuredImage);
  const price = product.priceRange.minVariantPrice;
  const compareAt = product.compareAtPriceRange.minVariantPrice;
  const showCompare = Number(compareAt.amount) > Number(price.amount);
  const attributes = await getProductAttributes(product.id).catch(() => []);
  const note = await getShippingSettings().then(shippingNote, () => null);
  const [forms, allReviews] = await Promise.all([getFormsSettings(), getApprovedReviews()]);
  const reviews = allReviews.filter((review) => review.product?.id === product.id);
  const average = averageRating(reviews);
  const careTips = product.careTips?.value?.trim();
  const related = product.completeTheLook?.references.nodes ?? [];

  // JSON-LD for search engines. "<" is escaped so product text can't close the script tag.
  const url = `${SITE_URL}/products/${encodeURIComponent(handle)}`;
  const structuredData = JSON.stringify([
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.title,
      description: product.description || undefined,
      url,
      brand: { "@type": "Brand", name: SITE_NAME },
      image: items.flatMap((item) => (item.kind === "image" ? [item.url] : [])),
      offers: {
        "@type": "Offer",
        url,
        priceCurrency: price.currencyCode,
        price: price.amount,
        availability: product.availableForSale ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      },
      // Only real, approved reviews are ever described to search engines.
      ...(average !== null
        ? {
            aggregateRating: { "@type": "AggregateRating", ratingValue: average, reviewCount: reviews.length },
            review: reviews.slice(0, 5).map((review) => ({
              "@type": "Review",
              author: { "@type": "Person", name: review.name },
              reviewRating: { "@type": "Rating", ratingValue: review.rating },
              reviewBody: review.body,
            })),
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: "Shop", item: `${SITE_URL}/shop` },
        ...(collection ? [{ name: collection.title, item: `${SITE_URL}/collections/${collection.handle}` }] : []),
        { name: product.title, item: url },
      ].map((crumb, position) => ({ "@type": "ListItem", position: position + 1, ...crumb })),
    },
  ]).replace(/</g, "\\u003c");

  return (
    <Container className="space-y-xl py-lg">
      <nav aria-label="Breadcrumb" className="font-label text-label-sm uppercase tracking-[0.05em] text-on-surface-variant">
        <Link href="/shop" className="hover:text-primary">
          Shop
        </Link>
        {collection && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/collections/${collection.handle}`} className="hover:text-primary">
              {collection.title}
            </Link>
          </>
        )}
        <span className="mx-2">/</span>
        <span aria-current="page">{product.title}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-2">
        <ProductGallery items={items} title={product.title} />

        <div className="flex flex-col gap-6">
          <div className="space-y-2">
            <h1 className="font-headline text-headline-lg text-on-surface">{product.title}</h1>
            <p className="font-headline text-headline-md text-primary">
              {formatPrice(price)}
              {showCompare && (
                <>
                  <span className="sr-only"> Was </span>
                  <s className="ml-3 font-body text-body-md text-outline">{formatPrice(compareAt)}</s>
                </>
              )}
            </p>
          </div>

          {product.description && (
            <p className="whitespace-pre-line font-body text-body-lg text-on-surface-variant">{product.description}</p>
          )}

          <AddToBagForm
            variants={product.variants.nodes.map((variant) => ({
              id: variant.id,
              title: variant.title,
              availableForSale: variant.availableForSale,
            }))}
            optionName={product.options[0]?.name ?? null}
          />

          {note && <p className="font-body text-body-md text-on-surface-variant">{note}</p>}

          <Link href="/pages/size-guide" className="link-underline w-fit font-label text-label-md text-secondary">
            Size guide
          </Link>

          <InfoDropdowns
            items={[
              { title: forms.productShippingTitle, body: forms.productShippingNote },
              { title: forms.productFounderTitle, body: forms.productFounderNote },
            ]}
          />

          {attributes.length > 0 && (
            <section aria-labelledby="product-details" className="space-y-2">
              <h2 id="product-details" className="font-headline text-headline-md text-on-surface">
                Details
              </h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 font-body text-body-md">
                {attributes.map(({ label, values }) => (
                  <div key={label} className="contents">
                    <dt className="font-semibold text-on-surface">{label}</dt>
                    <dd className="text-on-surface-variant">{values.join(", ")}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {careTips && (
            <section aria-labelledby="care-tips" className="space-y-2">
              <h2 id="care-tips" className="font-headline text-headline-md text-on-surface">
                Keep it shining
              </h2>
              <p className="whitespace-pre-line font-body text-body-md text-on-surface-variant">{careTips}</p>
            </section>
          )}
        </div>
      </div>

      <section aria-labelledby="product-reviews" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="product-reviews" className="font-headline text-headline-lg text-on-surface">
            Reviews
          </h2>
          {forms.reviewsOpen && <ReviewDialog productId={product.id} thanks={forms.reviewThanks} />}
        </div>
        {average === null ? (
          <p className="font-body text-body-lg text-on-surface-variant">No reviews of this piece yet.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <Stars rating={average} />
              <p className="font-label text-label-md text-on-surface-variant">
                {average} out of 5 from {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              </p>
            </div>
            <Grid>
              {reviews.map((review) => (
                <div key={review.id} className="col-span-4 md:col-span-4 lg:col-span-4">
                  <ReviewCard review={review} />
                </div>
              ))}
            </Grid>
          </>
        )}
      </section>

      {related.length > 0 && (
        <section aria-labelledby="complete-the-look" className="space-y-md">
          <h2 id="complete-the-look" className="font-headline text-headline-lg text-on-surface">
            Complete the look
          </h2>
          <Grid>
            {related.map((item) => (
              <div key={item.id} className="col-span-2 md:col-span-4 lg:col-span-3">
                <ProductCard product={item} />
              </div>
            ))}
          </Grid>
        </section>
      )}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />
    </Container>
  );
}
