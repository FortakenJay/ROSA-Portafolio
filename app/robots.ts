import type { MetadataRoute } from "next";
import { ANSWER_CRAWLERS, TRAINING_CRAWLERS } from "@/lib/crawlers";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: "/api/" },
      { userAgent: ANSWER_CRAWLERS, allow: "/", disallow: "/api/" },
      { userAgent: TRAINING_CRAWLERS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
