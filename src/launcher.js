import { spawn } from "node:child_process";

export function launchCodex({ context, prompt = "", cwd = process.cwd(), resume = false, passthrough = [] }) {
  const userPrompt = prompt.trim();
  const initial = `${context}\n\n# Demande actuelle\n\n${userPrompt || "Reprends naturellement le travail utile dans ce répertoire. Commence par demander ce que nous faisons aujourd’hui."}`;
  const args = resume
    ? ["resume", "--last", initial, ...passthrough]
    : ["-C", cwd, ...passthrough, initial];

  const child = spawn("codex", args, { cwd, stdio: "inherit" });
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (signal) reject(new Error(`Codex interrompu par ${signal}`));
      else resolve(code ?? 1);
    });
  });
}
