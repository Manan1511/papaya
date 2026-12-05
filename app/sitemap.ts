import type { MetadataRoute } from "next";
import { listPublished } from "../lib/cms/entries";
import { pageKind, postKind } from "../lib/cms/model";
import { SITE_URL } from "../lib/content/site";
import { getShoppableCollections, getSitemapProducts } from "../lib/shopify/catalog";

// Built when asked for, so a new product, page or post is listed without a deploy.
export const dynamic = "force-dynamic";

const STATIC_PATHS = ["/", "/shop", "/collections", "/story", "/diary", "/reviews", "/contact"];
const POLICY_PATHS = ["/policies/privacy-policy", "/policies/terms-of-service", "/policies/refund-policy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // A part that can't be read is left out, rather than failing the whole map.
  const [products, collections, pages, posts] = await Promise.all([
    getSitemapProducts().catch(() => []),
    getShoppableCollections().catch(() => []),
    listPublished(pageKind).catch(() => []),
    listPublished(postKind).catch(() => []),
  ]);

  const at = (path: string, lastModified?: string) => ({ url: `${SITE_URL}${path}`, ...(lastModified ? { lastModified } : {}) });

  return [
    ...STATIC_PATHS.map((path) => at(path)),
    ...collections.map((collection) => at(`/collections/${encodeURIComponent(collection.handle)}`)),
    ...products.map((product) => at(`/products/${encodeURIComponent(product.handle)}`, product.updatedAt)),
    ...pages.map((page) => at(`/pages/${page.slug}`)),
    ...posts.map((post) => at(`/diary/${post.slug}`, post.content.publishedOn)),
    ...POLICY_PATHS.map((path) => at(path)),
  ];
}
