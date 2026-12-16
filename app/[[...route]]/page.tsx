import { Site } from "@/components/Site";
import { Note } from "@/components/Note";
import { notFound } from "next/navigation";
import { published, site } from "@/lib/server";
import { description, projectPath } from "@/lib/public";
import { isSierra, pages } from "@/lib/navigation";
import { pageNonce } from "@/lib/server";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ route?: string[] }> };
async function load({ params }: Props) {
  const path = "/" + ((await params).route || []).join("/");
  const c = published(),
    note = c.articles.find((a) => "/library/" + a.slug === path);
  const project = c.projects.find(
    (p) => !isSierra(p) && projectPath(p) === path,
  );
  if (!pages[path] && !note && !project) notFound();
  return { path, c, note, project };
}
export async function generateMetadata(props: Props) {
  const { path, c, note, project } = await load(props);
  const title =
    path === "/"
      ? c.settings.title
      : (note?.title || project?.name || c.headings[path] || pages[path]) +
        " — " +
        c.profile.name;
  const summary = description(c, path, note, project);
  return {
    metadataBase: new URL(site),
    title,
    description: summary,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: summary,
      url: path,
      images: [
        {
          url: "/identity-928.webp",
          width: 928,
          height: 935,
          alt: "Sigma artwork by " + c.profile.name,
        },
      ],
      ...(note
        ? {
            type: "article",
            publishedTime: note.date,
            modifiedTime: note.updated || note.date,
            tags: note.tags,
          }
        : { type: "website" }),
    },
  };
}
export default async function Page(props: Props) {
  const { path, c, note, project } = await load(props);
  const p = c.profile;
  return (
    <>
      <Site
        path={path}
        c={c}
        note={note}
        project={project}
        article={note && <Note note={note} all={c.articles} />}
      />
      <script
        nonce={await pageNonce()}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            note
              ? {
                  "@context": "https://schema.org",
                  "@type": "Article",
                  headline: note.title,
                  datePublished: note.date,
                  dateModified: note.updated || note.date,
                  author: { "@type": "Person", name: p.name },
                  url: site + path,
                  image: site + "/identity-928.webp",
                }
              : {
                  "@context": "https://schema.org",
                  "@type": "Person",
                  name: p.name,
                  url: site,
                  image: site + "/identity-928.webp",
                },
          ).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
