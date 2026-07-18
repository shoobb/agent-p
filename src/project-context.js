import path from "node:path";
import { discoverProjects } from "./projects.js";

export function selectProject(cwd, projects) {
  const current = path.resolve(cwd);
  return projects
    .filter((project) => current === path.resolve(project.directory) || current.startsWith(`${path.resolve(project.directory)}${path.sep}`))
    .sort((a, b) => b.directory.length - a.directory.length)[0] || null;
}

export async function resolveProjectContext(cwd) {
  const project = selectProject(cwd, await discoverProjects());
  return {
    project,
    scope:project ? `project:${path.basename(project.directory)}` : `path:${path.resolve(cwd)}`
  };
}

export function renderSelectedProject(selection) {
  return selection.project
    ? `# Contexte de projet sélectionné\n\nProjet actif : **${selection.project.label}** — \`${selection.project.directory}\`. Les souvenirs rappelés sont limités à ce projet et à la portée globale.`
    : `# Contexte de projet sélectionné\n\nAucun projet reconnu pour ce répertoire. Les souvenirs rappelés sont limités à \`${selection.scope}\` et à la portée globale.`;
}
