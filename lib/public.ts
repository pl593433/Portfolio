import type { Content, Article } from "./content";
import { pages, isSierra } from "./navigation";
export function projectPath(item: Content["projects"][number]) {
  return isSierra(item)
    ? "/sierra"
    : item.slug
      ? "/projects/" + item.slug
      : undefined;
}
export function description(
  c: Content,
  path: string,
  note?: Article,
  project?: Content["projects"][number],
) {
  const descriptions: Record<string, string> = {
    "/": c.settings.description,
    "/about": c.profile.bio,
    "/contact": c.copy.contactIntro,
    "/identity": c.copy.identityIntro,
    "/vision": c.profile.vision,
    "/research": c.copy.researchIntro,
    "/journey": c.journey[0]?.description,
    "/projects":
      "Engineering projects, development notes and technical decisions by " +
      c.profile.name,
    "/sierra": c.projects.find(isSierra)?.description || c.copy.sierraTagline,
    "/skills": "Skills and current areas of practice for " + c.profile.name,
    "/learning":
      "Learning logs, study notes and next steps for " + c.profile.name,
    "/library":
      "Programming notes, mathematical experiments and research by " +
      c.profile.name,
  };
  return (
    c.descriptions[path] ||
    note?.question ||
    note?.body ||
    project?.description ||
    descriptions[path] ||
    c.settings.description
  )
    .replace(/[#*\n]+/g, " ")
    .trim()
    .slice(0, 220);
}
export function navigation(c: Content) {
  const links = Object.entries(pages).map(([path, name]) => [
    path,
    c.labels[path] || name,
  ]);
  const commands: Record<string, string> = {
    whoami: c.profile.name + " · " + c.copy.role,
    ...Object.fromEntries(
      links.slice(1).map(([path]) => [path.slice(1), description(c, path)]),
    ),
    projects:
      c.projects.map((p) => p.name + " · " + p.status).join("\n") ||
      "No entries yet.",
    skills:
      (c.skills?.map((a) => a.title) ?? c.learning.map((a) => a.topic)).join(
        " · ",
      ) || "No entries yet.",
  };
  commands.help = Object.keys(commands).join(" · ") + " · clear";
  return { links, commands };
}
