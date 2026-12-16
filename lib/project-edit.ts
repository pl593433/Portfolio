import type { Content } from "./content";

type Project = Content["projects"][number];

export const projectRequired = {
  name: "Project name",
  category: "Category",
  status: "Project status",
  description: "Description",
};

export function hasProjectData(project: Project) {
  return Object.values(project).some((v) =>
    Array.isArray(v)
      ? v.some((s) => s.trim())
      : typeof v === "string"
        ? v.trim()
        : v === true,
  );
}

export function missingField(project: Project) {
  if (!hasProjectData(project)) return;
  return (
    Object.keys(projectRequired) as (keyof typeof projectRequired)[]
  ).find((field) => !project[field].trim());
}
