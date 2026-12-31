import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/gn/unsubscribe", "/email-studio"],
      },
    ],
    sitemap: "https://gauravpatil.site/sitemap.xml",
    host: "https://gauravpatil.site",
  };
}
