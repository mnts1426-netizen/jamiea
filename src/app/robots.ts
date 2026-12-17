import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://jamiea.vercel.app";

/* Search engines see the welcome page and the legal pages only; students' pages and shared links stay out of search. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/$", "/login", "/privacy", "/terms"], disallow: ["/"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
