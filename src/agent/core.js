import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { homedir } from "node:os";
import { ROOT } from "../config.js";

const DATA_DIR = path.join(ROOT, ".orion", "p-agent");
const STATE_FILE = path.join(DATA_DIR, "state.json");
const EVENTS_FILE = path.join(DATA_DIR, "events.jsonl");

const DEFAULT_STATE = {
  version: 1,
  mode: "idle",
  mission: null,
  updatedAt: null
};

function cleanText(value, limit = 4000) {
  return String(value ?? "").trim().slice(0, limit);
}

export class AgentCore {
  constructor({ dataDir = DATA_DIR } = {}) {
    this.dataDir = dataDir;
    this.stateFile = path.join(dataDir, "state.json");
    this.eventsFile = path.join(dataDir, "events.jsonl");
  }

  async ensure() {
    await mkdir(this.dataDir, { recursive: true });
    try { await readFile(this.stateFile, "utf8"); }
    catch { await writeFile(this.stateFile, `${JSON.stringify(DEFAULT_STATE, null, 2)}\n`); }
  }

  async state() {
    await this.ensure();
    return JSON.parse(await readFile(this.stateFile, "utf8"));
  }

  async events(limit = 100) {
    await this.ensure();
    let content = "";
    try { content = await readFile(this.eventsFile, "utf8"); } catch {}
    return content.trim().split("\n").filter(Boolean).map((line) => JSON.parse(line)).slice(-limit).reverse();
  }

  async #save(state, event) {
    await this.ensure();
    const now = new Date().toISOString();
    const next = { ...state, updatedAt: now };
    await writeFile(this.stateFile, `${JSON.stringify(next, null, 2)}\n`);
    const entry = { id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`, at: now, ...event };
    await appendFile(this.eventsFile, `${JSON.stringify(entry)}\n`);
    return { state: next, event: entry };
  }

  async start({ objective, cwd = homedir(), budget = 12, permissions = {} }) {
    const text = cleanText(objective);
    if (!text) throw new Error("décris d’abord la mission");
    const current = await this.state();
    if (current.mode === "running") throw new Error("une mission est déjà active");
    const mission = {
      id: `P-${Date.now()}`,
      objective: text,
      cwd: path.resolve(cleanText(cwd, 1000) || homedir()),
      budget: Math.max(1, Math.min(100, Number(budget) || 12)),
      actionsUsed: 0,
      permissions: {
        localRead: true,
        localWrite: permissions.localWrite !== false,
        tests: permissions.tests !== false,
        install: Boolean(permissions.install),
        external: Boolean(permissions.external),
        destructive: false
      },
      startedAt: new Date().toISOString(),
      completedAt: null,
      result: null
    };
    return this.#save({ version: 1, mode: "running", mission }, {
      kind: "mission-started", level: "active", title: "Mission activée", detail: text, missionId: mission.id
    });
  }

  async pause(reason = "Pause demandée par l’utilisateur") {
    const current = await this.state();
    if (!current.mission) throw new Error("aucune mission à mettre en pause");
    return this.#save({ ...current, mode: "paused" }, {
      kind: "mission-paused", level: "warning", title: "Mission en pause", detail: cleanText(reason), missionId: current.mission.id
    });
  }

  async resume() {
    const current = await this.state();
    if (!current.mission || current.mode !== "paused") throw new Error("aucune mission en pause à reprendre");
    return this.#save({ ...current, mode: "running" }, {
      kind: "mission-resumed", level: "active", title: "Mission reprise", detail: current.mission.objective, missionId: current.mission.id
    });
  }

  async complete(result = "Mission terminée") {
    const current = await this.state();
    if (!current.mission) return { state: current, event: null };
    const mission = { ...current.mission, completedAt: new Date().toISOString(), result: cleanText(result) };
    return this.#save({ ...current, mode: "complete", mission }, {
      kind: "mission-completed", level: "success", title: "Mission terminée", detail: mission.result, missionId: mission.id
    });
  }

  async record({ kind = "activity", level = "info", title, detail = "" }) {
    const current = await this.state();
    const cleanKind = cleanText(kind, 80);
    const significant = ["commandExecution", "fileChange", "mcpToolCall", "webSearch"].includes(cleanKind);
    const active = current.mode === "running" && current.mission;
    const actionsUsed = active && significant ? (current.mission.actionsUsed || 0) + 1 : (current.mission?.actionsUsed || 0);
    const budgetReached = Boolean(active && significant && actionsUsed >= current.mission.budget);
    const mission = current.mission ? { ...current.mission, actionsUsed } : null;
    const next = budgetReached ? { ...current, mode: "paused", mission } : { ...current, mission };
    const saved = await this.#save(next, {
      kind: cleanKind, level: cleanText(level, 30), title: cleanText(title, 200),
      detail: cleanText(budgetReached ? `${detail}\nBudget atteint : pause automatique.` : detail),
      missionId: active ? current.mission.id : null
    });
    return { ...saved, budgetReached };
  }

  missionPrompt(mission) {
    const allowed = Object.entries(mission.permissions).filter(([, value]) => value).map(([key]) => key).join(", ");
    return `# Mission P — mode agent supervisé\n\nObjectif : ${mission.objective}\nRépertoire : ${mission.cwd}\nBudget indicatif : ${mission.budget} actions significatives.\nPermissions actives : ${allowed || "lecture seulement"}.\n\nTravaille de façon autonome jusqu’à atteindre l’objectif ou rencontrer une limite. Journalise clairement les étapes. Demande une autorisation avant toute installation, action externe, suppression, action sensible ou dépassement de la portée. Vérifie le résultat. Arrête-toi après trois échecs similaires ou lorsque le budget est atteint, puis fournis un bilan précis.`;
  }

  resumePrompt(mission) {
    return `${this.missionPrompt(mission)}\n\nLa mission reprend après une pause. Commence par vérifier l’état actuel et ce qui a déjà été réalisé avant de poursuivre.`;
  }
}

export const agentCore = new AgentCore();
