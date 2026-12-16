import { published, site } from "@/lib/server";
import { projectPath } from "@/lib/public";
import { pages } from "@/lib/navigation";
export const dynamic = "force-dynamic";
export default function sitemap() {
  return [
    ...Object.keys(pages),
    ...published()
      .projects.map(projectPath)
      .filter((p) => p?.startsWith("/projects/")),
    ...published().articles.map((a) => "/library/" + a.slug),
  ].map((p) => ({ url: site + p }));
}
