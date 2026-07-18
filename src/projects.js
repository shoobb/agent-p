import { readdir, readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

const IGNORED = new Set([
  "Bureau", "Desktop", "Documents", "Images", "Modèles", "Musique", "Public",
  "Téléchargements", "Vidéos", "miniconda3", "snap", "node_modules"
]);
const MARKERS = new Set(["package.json", "README.md", "index.html", ".git", "Cargo.toml", "pyproject.toml"]);

async function inspectDirectory(directory) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch { return null; }
  if (!entries.some((entry) => MARKERS.has(entry.name))) return null;

  let modified = (await stat(directory)).mtime;
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    try {
      const time = (await stat(path.join(directory, entry.name))).mtime;
      if (time > modified) modified = time;
    } catch { /* Le fichier a pu disparaître pendant l'inventaire. */ }
  }

  let label = path.basename(directory).replaceAll("-", " ");
  const html = entries.find((entry) => entry.isFile() && entry.name === "index.html");
  if (html) {
    try {
      const source = await readFile(path.join(directory, html.name), "utf8");
      label = source.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim() || label;
    } catch { /* Le nom du dossier reste un bon repli. */ }
  }
  return { label, directory, modified };
}

export async function discoverProjects(home = homedir()) {
  const entries = await readdir(home, { withFileTypes: true });
  const candidates = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith(".") && !IGNORED.has(entry.name))
    .map((entry) => inspectDirectory(path.join(home, entry.name)));
  return (await Promise.all(candidates)).filter(Boolean).sort((a, b) => b.modified - a.modified);
}

export async function renderProjectIndex() {
  const projects = await discoverProjects();
  if (!projects.length) return "";
  return [
    "# Inventaire automatique des projets",
    "",
    "Projets reconnus sur le disque, du plus récemment modifié au plus ancien :",
    "",
    ...projects.map((project) => `- **${project.label}** — \`${project.directory}\` — activité ${project.modified.toISOString()}`)
  ].join("\n");
}
