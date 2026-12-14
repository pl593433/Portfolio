import { site } from "@/lib/server";
export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules: { userAgent: "*", disallow: ["/admin", "/api"] },
    sitemap: site + "/sitemap.xml",
  };
}
