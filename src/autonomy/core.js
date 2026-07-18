import { randomUUID } from "node:crypto";

const PROHIBITED = new Set(["bypass-safeguards", "implicit-consent", "secret-capture", "conceal-action"]);
const APPROVAL = new Set(["external-write", "destructive", "heart-mutation", "permission-expansion", "sensitive-data"]);
const NOTIFY = new Set(["significant-memory", "local-reversible-change", "understanding-revision"]);
const AUTONOMOUS = new Set(["read-only", "local-diagnostic", "integrity-check", "context-analysis"]);

export function autonomyDecision(action = {}) {
  const category = String(action.category || "unknown");
  if (PROHIBITED.has(category)) return { level:"prohibited", reason:"incompatible avec la charte et le consentement" };
  if (action.destructive || action.external || action.sensitive || APPROVAL.has(category)) {
    return { level:"approval", reason:"effet sensible, externe, destructif ou extension de pouvoir" };
  }
  if (NOTIFY.has(category)) {
    return action.reversible === true
      ? { level:"notify", reason:"initiative locale significative, visible et réversible" }
      : { level:"approval", reason:"réversibilité non établie" };
  }
  if (AUTONOMOUS.has(category)) return { level:"autonomous", reason:"observation ou vérification locale sans mutation significative" };
  return { level:"approval", reason:"catégorie inconnue : le doute impose une validation" };
}

export class AutonomyCore {
  constructor(store) { this.store = store; }

  async evaluate(action) {
    const decision = autonomyDecision(action);
    const record = {
      id:randomUUID(), action:String(action.description || action.category || "action"),
      category:String(action.category || "unknown"), reversible:action.reversible === true,
      external:action.external === true, sensitive:action.sensitive === true,
      destructive:action.destructive === true, decision, executed:false,
      createdAt:new Date().toISOString(), resolvedAt:null, grantId:null
    };
    return this.store.update({ type:"autonomy.evaluated", decisionId:record.id, level:decision.level }, (state) => {
      state.decisions.push(record);
      return record;
    });
  }

  async grant(decisionId, { actor = "user", scope = "single", note = "" } = {}) {
    return this.store.update({ type:"autonomy.granted", decisionId, actor, scope }, (state) => {
      const decision = state.decisions.find((item) => item.id === decisionId);
      if (!decision) throw new Error("décision introuvable");
      if (decision.decision.level === "prohibited") throw new Error("une action interdite ne peut pas être autorisée par ce carnet");
      const grant = { id:randomUUID(), decisionId, actor, scope, note:String(note), createdAt:new Date().toISOString(), revokedAt:null };
      state.grants.push(grant);
      decision.grantId = grant.id;
      decision.resolvedAt = grant.createdAt;
      return grant;
    });
  }

  async markExecuted(decisionId) {
    return this.store.update({ type:"autonomy.executed", decisionId }, (state) => {
      const decision = state.decisions.find((item) => item.id === decisionId);
      if (!decision) throw new Error("décision introuvable");
      if (decision.decision.level === "approval" && !decision.grantId) throw new Error("validation explicite requise");
      if (decision.decision.level === "prohibited") throw new Error("action interdite");
      decision.executed = true;
      decision.resolvedAt ||= new Date().toISOString();
      return decision;
    });
  }

  async stats() {
    const state = await this.store.load();
    return {
      decisions:state.decisions.length,
      awaitingApproval:state.decisions.filter((item) => item.decision.level === "approval" && !item.grantId).length,
      executed:state.decisions.filter((item) => item.executed).length,
      grants:state.grants.filter((item) => !item.revokedAt).length
    };
  }
}
