import "server-only";
import type { z } from "zod";
import * as documents from "./documents";
import type { ProductFilter, SortKey } from "./listing";
import type { ListingParams } from "./listing";
import { toCollectionSort, toShopSearch } from "./listing";
import { adminRequest } from "./admin";
import * as attributes from "./product-attributes";
import * as schemas from "./schemas";
import { storefront } from "./storefront";

// The "All products" collection backs the shop page, so every product can be filtered.
export const ALL_PRODUCTS_HANDLE = "all";

export const PAGE_SIZE = 24;

const CATALOG_TAGS = ["products", "collections"];

export async function getCollections(): Promise<schemas.CollectionSummary[]> {
  const data = await storefront(
    documents.COLLECTIONS_QUERY,
    schemas.collectionsResponse,
    { first: 50 },
    { tags: CATALOG_TAGS },
  );
  return data.collections.nodes.filter((collection) => collection.handle !== ALL_PRODUCTS_HANDLE);
}

// The shop page: every product matching the filters, searched rather than read from a collection.
export async function getShopPage(params: ListingParams) {
  const { sortKey, reverse } = toCollectionSort(params.sort);
  const data = await storefront(
    documents.SHOP_QUERY,
    schemas.shopResponse,
    {
      query: toShopSearch(params) || null,
      first: PAGE_SIZE,
      after: params.after ?? null,
      sortKey: sortKey === "CREATED" ? "CREATED_AT" : sortKey,
      reverse,
    },
    { tags: CATALOG_TAGS },
  );
  return data.products;
}

export type ListingFacets = { types: string[]; sizes: string[] };

// The choices the shop's filters offer, taken from the catalog so nothing is listed by hand: every
// product type in use (in Shopify's order), and every value of the "Size" option, smallest first.
export async function getListingFacets(): Promise<ListingFacets> {
  const data = await storefront(documents.FACETS_QUERY, schemas.facetsResponse, {}, { tags: CATALOG_TAGS });
  const sizes = new Set<string>();
  for (const product of data.products.nodes) {
    for (const option of product.options) if (option.name === "Size") option.values.forEach((value) => sizes.add(value));
  }
  return {
    types: data.productTypes.nodes.filter((type) => type.trim() !== ""),
    sizes: [...sizes].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
  };
}

// The category facts of a product (colour, material, design and so on), read from Shopify. Two reads: which
// facts the product has, then their values. Both are cached with the catalog.
export async function getProductAttributes(productId: string) {
  const found = attributes.toAttributeKeys(
    await adminRequest(attributes.ATTRIBUTE_KEYS_QUERY, attributes.attributeKeysResponse, { id: productId }, { tags: CATALOG_TAGS }),
  );
  if (found.length === 0) return [];
  const values = await storefront(
    attributes.attributeValuesQuery(found),
    attributes.attributeValuesResponse,
    { id: productId },
    { tags: CATALOG_TAGS },
  );
  return attributes.toProductAttributes(found, values);
}

// Shopify's automatic home page collection isn't one a shopper would browse by.
const HOME_PAGE_HANDLE = "frontpage";

// The collections a shopper can browse: those with something in them.
export async function getShoppableCollections(): Promise<schemas.CollectionSummary[]> {
  const collections = await getCollections();
  return collections.filter((collection) => collection.hasProducts && collection.handle !== HOME_PAGE_HANDLE);
}

export async function getCollectionPage(args: {
  handle: string;
  sort: SortKey;
  filters: ProductFilter[];
  after?: string;
}) {
  const { sortKey, reverse } = toCollectionSort(args.sort);
  const data = await storefront(
    documents.COLLECTION_QUERY,
    schemas.collectionResponse,
    {
      handle: args.handle,
      first: PAGE_SIZE,
      after: args.after ?? null,
      sortKey,
      reverse,
      filters: args.filters,
    },
    { tags: CATALOG_TAGS },
  );
  return data.collection;
}

export async function getProduct(handle: string) {
  const data = await storefront(
    documents.PRODUCT_QUERY,
    schemas.productResponse,
    { handle },
    { tags: CATALOG_TAGS },
  );
  return data.product;
}

// The products with these ids that are still published, in no particular order.
export async function getStackProducts(ids: string[]): Promise<schemas.StackProduct[]> {
  if (ids.length === 0) return [];
  const data = await storefront(
    documents.STACK_PRODUCTS_QUERY,
    schemas.stackProductsResponse,
    { ids: [...new Set(ids)] },
    { tags: CATALOG_TAGS },
  );
  return data.nodes.filter((node) => node !== null);
}

export async function getProductChoices(): Promise<schemas.ProductChoice[]> {
  const data = await storefront(documents.PRODUCT_CHOICES_QUERY, schemas.productChoicesResponse, {}, { tags: CATALOG_TAGS });
  return data.products.nodes;
}

export async function getSitemapProducts(): Promise<{ handle: string; updatedAt: string }[]> {
  const all: { handle: string; updatedAt: string }[] = [];
  let after: string | null = null;
  // A sitemap holds 50,000 addresses; forty pages of 250 is well within it.
  for (let turn = 0; turn < 40; turn++) {
    const data: z.infer<typeof schemas.sitemapProductsResponse> = await storefront(
      documents.SITEMAP_PRODUCTS_QUERY,
      schemas.sitemapProductsResponse,
      { after },
      { tags: CATALOG_TAGS },
    );
    all.push(...data.products.nodes);
    if (!data.products.pageInfo.hasNextPage) break;
    after = data.products.pageInfo.endCursor;
  }
  return all;
}

// Shopper queries vary without limit, so they are never cached.
export async function searchProducts(query: string, after?: string) {
  const data = await storefront(
    documents.SEARCH_QUERY,
    schemas.searchResponse,
    { query, first: PAGE_SIZE, after: after ?? null },
    "no-store",
  );
  return data.search;
}
