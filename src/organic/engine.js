import { randomUUID } from "node:crypto";
import { keywords, overlap } from "./text.js";

const DAY = 86_400_000;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const EPISTEMIC_STATUSES = Object.freeze(["verified", "declared", "probable", "symbolic", "unknown"]);

export function epistemicStatus(input = {}) {
  if (input.epistemicStatus === "symbolic" || input.epistemicStatus === "unknown") return input.epistemicStatus;
  if (input.source?.kind === "observed") return "verified";
  if (input.source?.kind === "declared") return "declared";
  if (input.source?.kind === "inferred") return "probable";
  return "unknown";
}

function effectiveImportance(memory, now) {
  if (memory.protected) return 1;
  const age = Math.max(0, now - new Date(memory.lastUsedAt || memory.createdAt)) / DAY;
  const decay = Math.exp(-age / 180);
  return clamp(memory.importance * (0.55 + 0.45 * decay) + Math.log1p(memory.recallCount) * 0.03);
}

function lifecycle(memory, now) {
  if (memory.protected) return "active";
  const strength = effectiveImportance(memory, now);
  const idleDays = Math.max(0, now - new Date(memory.lastUsedAt || memory.createdAt)) / DAY;
  if (idleDays > 730 && strength < 0.25) return "archived";
  if (idleDays > 90 && strength < 0.45) return "dormant";
  return "active";
}

export class OrganicMemory {
  constructor(store) { this.store = store; }

  async remember(input) {
    const now = new Date().toISOString();
    const source = input.source || { kind: "inferred" };
    const memory = {
      id: randomUUID(),
      type: input.type || "episode",
      title: input.title || "Souvenir",
      summary: String(input.summary || "").trim(),
      scope: input.scope || "global",
      category: input.category || "general",
      keywords: input.keywords || keywords(`${input.title} ${input.summary} ${input.category} ${input.scope}`),
      importance: clamp(input.importance ?? 0.5),
      confidence: clamp(input.confidence ?? 0.7),
      epistemicStatus: epistemicStatus({ ...input, source }),
      protected: Boolean(input.protected),
      state: input.protected ? "active" : (input.state || "active"),
      source,
      createdAt: now,
      updatedAt: now,
      lastUsedAt: null,
      recallCount: 0,
      revisions: []
    };
    return this.store.update({ type: "memory.created", memoryId: memory.id }, (state) => {
      state.memories.push(memory);
      this.#strengthenLinks(state, memory);
      return memory;
    });
  }

  #strengthenLinks(state, memory) {
    for (const other of state.memories) {
      if (other.id === memory.id) continue;
      const affinity = overlap(memory.keywords, other.keywords);
      if (affinity < 0.2 && memory.scope !== other.scope) continue;
      const existing = state.links.find((link) =>
        (link.from === memory.id && link.to === other.id) || (link.from === other.id && link.to === memory.id));
      if (existing) {
        existing.weight = clamp(existing.weight + Math.max(0.03, affinity * 0.12));
        existing.observations++;
        existing.updatedAt = memory.createdAt;
      } else {
        state.links.push({
          id: randomUUID(), from: memory.id, to: other.id,
          relation: memory.scope === other.scope ? "même contexte" : "sujets associés",
          weight: clamp(0.2 + affinity * 0.5), observations: 1, createdAt: memory.createdAt, updatedAt: memory.createdAt
        });
      }
    }
  }

  async recall(query, { scope, limit = 8, now = new Date(), strictScope = false } = {}) {
    const state = await this.store.load();
    const queryKeywords = keywords(query, 24);
    const nowMs = now.getTime();
    const candidates = strictScope
      ? state.memories.filter((memory) => memory.scope === "global" || memory.scope === scope)
      : state.memories;
    const ranked = candidates.map((memory) => {
      memory.state = lifecycle(memory, nowMs);
      const relevance = overlap(queryKeywords, memory.keywords);
      const exactScope = Boolean(scope && memory.scope === scope);
      const scopeMatch = exactScope ? 0.2 : memory.scope === "global" ? 0.04 : 0;
      const statePenalty = memory.state === "archived" ? 0.25 : memory.state === "dormant" ? 0.08 : 0;
      const score = relevance * 0.58 + effectiveImportance(memory, nowMs) * 0.18 + memory.confidence * 0.12 + scopeMatch - statePenalty;
      return { memory, score, relevance, exactScope };
    }).filter(({ score, relevance, exactScope }) => score >= 0.2 && (relevance > 0 || exactScope))
      .sort((a, b) => b.score - a.score).slice(0, limit);

    if (ranked.length) {
      const ids = new Set(ranked.map(({ memory }) => memory.id));
      await this.store.update({ type: "memory.recalled", memoryIds: [...ids], queryKeywords }, (fresh) => {
        for (const memory of fresh.memories) if (ids.has(memory.id)) {
          memory.lastUsedAt = now.toISOString();
          memory.recallCount++;
          memory.state = "active";
        }
      });
    }
    return ranked;
  }

  async maintain(now = new Date()) {
    return this.store.update({ type: "maintenance.completed" }, (state) => {
      const changes = [];
      for (const memory of state.memories) {
        if (!EPISTEMIC_STATUSES.includes(memory.epistemicStatus)) {
          memory.epistemicStatus = epistemicStatus(memory);
          changes.push({ id: memory.id, field:"epistemicStatus", to:memory.epistemicStatus });
        }
        const next = lifecycle(memory, now.getTime());
        if (memory.state !== next) changes.push({ id: memory.id, from: memory.state, to: next });
        memory.state = next;
      }
      state.links = state.links.filter((link) => link.weight >= 0.08);
      return { memories: state.memories.length, links: state.links.length, changes };
    });
  }

  async stats() {
    const state = await this.store.load();
    const states = Object.groupBy ? Object.groupBy(state.memories, (memory) => memory.state) : null;
    return {
      memories: state.memories.length,
      links: state.links.length,
      active: states ? (states.active?.length || 0) : state.memories.filter((m) => m.state === "active").length,
      dormant: state.memories.filter((m) => m.state === "dormant").length,
      archived: state.memories.filter((m) => m.state === "archived").length
    };
  }

  async auditIntegrity() {
    const state = await this.store.load();
    const issues = [];
    for (const memory of state.memories) {
      if (!memory.source?.kind) issues.push({ id:memory.id, issue:"missing-source" });
      if (!EPISTEMIC_STATUSES.includes(memory.epistemicStatus)) issues.push({ id:memory.id, issue:"missing-epistemic-status" });
      if (memory.epistemicStatus === "verified" && memory.source?.kind !== "observed") {
        issues.push({ id:memory.id, issue:"unsupported-verification" });
      }
    }
    return { ok:issues.length === 0, checked:state.memories.length, issues };
  }
}
