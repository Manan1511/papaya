import type { MetadataRoute } from "next";
import { SITE_URL } from "../lib/content/site";

// Keep the admin, account, bag and API routes out of search results.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: ["/admin", "/account", "/cart", "/checkout", "/order-confirmed", "/search", "/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
