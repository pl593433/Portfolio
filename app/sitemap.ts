import { published, site } from "@/lib/server";
import { pages } from "@/lib/navigation";
export const dynamic = "force-dynamic";
export default function sitemap() {
  return [
    ...Object.keys(pages),
    ...published().articles.map((a) => "/library/" + a.slug),
  ].map((p) => ({ url: site + p }));
}
