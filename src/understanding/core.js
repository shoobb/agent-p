import { randomUUID } from "node:crypto";

const clamp = (value) => Math.min(1, Math.max(0, Number(value)));
const list = (value) => Array.isArray(value) ? value.map(String).map((item) => item.trim()).filter(Boolean) : [];

export class UnderstandingCore {
  constructor(store) { this.store = store; }

  async record({ statement, evidence = [], counterEvidence = [], unknowns = [], confidence = .5, provenance = [] }) {
    if (!String(statement || "").trim()) throw new Error("compréhension vide");
    const now = new Date().toISOString();
    const entry = {
      id:randomUUID(), statement:String(statement).trim(), evidence:list(evidence),
      counterEvidence:list(counterEvidence), unknowns:list(unknowns), confidence:clamp(confidence),
      provenance:list(provenance), status:"active", createdAt:now, updatedAt:now, revisions:[]
    };
    return this.store.update({ type:"understanding.recorded", understandingId:entry.id }, (state) => {
      state.entries.push(entry);
      return entry;
    });
  }

  async revise(id, changes, { reason, actor = "system" } = {}) {
    if (!String(reason || "").trim()) throw new Error("raison de révision requise");
    return this.store.update({ type:"understanding.revised", understandingId:id, actor, reason }, (state) => {
      const entry = state.entries.find((item) => item.id === id);
      if (!entry) throw new Error("compréhension introuvable");
      const before = structuredClone(entry);
      for (const key of ["evidence", "counterEvidence", "unknowns", "provenance"]) {
        if (key in changes) entry[key] = list(changes[key]);
      }
      if ("statement" in changes) entry.statement = String(changes.statement).trim();
      if ("confidence" in changes) entry.confidence = clamp(changes.confidence);
      if ("status" in changes && ["active", "superseded", "withdrawn"].includes(changes.status)) entry.status = changes.status;
      entry.updatedAt = new Date().toISOString();
      entry.revisions.push({ id:randomUUID(), reason:String(reason).trim(), actor, at:entry.updatedAt, before });
      return entry;
    });
  }

  async active(limit = 5) {
    const state = await this.store.load();
    return state.entries.filter((item) => item.status === "active")
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, limit);
  }

  async stats() {
    const state = await this.store.load();
    return {
      entries:state.entries.length,
      active:state.entries.filter((item) => item.status === "active").length,
      revisions:state.entries.reduce((sum, item) => sum + item.revisions.length, 0)
    };
  }
}
