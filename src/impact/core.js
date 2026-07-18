import { randomUUID } from "node:crypto";

const cleanList = (value) => Array.isArray(value) ? value.map(String).map((item) => item.trim()).filter(Boolean) : [];

export function impactDecision(input) {
  if (input.permission !== true) return { status:"blocked", reason:"permission absente ou non établie" };
  if (input.consent !== true) return { status:"review", reason:"consentement absent, incertain ou non applicable à clarifier" };
  if (!String(input.intendedBenefit || "").trim()) return { status:"incomplete", reason:"bénéfice concret non défini" };
  if (!String(input.verification || "").trim()) return { status:"incomplete", reason:"résultat impossible à vérifier" };
  if (cleanList(input.risks).length && input.reversible !== true) return { status:"review", reason:"risque identifié sans réversibilité établie" };
  return { status:"proceed-cautiously", reason:"conditions minimales documentées" };
}

export class ImpactCore {
  constructor(store) { this.store = store; }

  async assess(input) {
    if (!String(input.action || "").trim()) throw new Error("action à évaluer requise");
    const now = new Date().toISOString();
    const decision = impactDecision(input);
    const assessment = {
      id:randomUUID(), action:String(input.action).trim(), beneficiaries:cleanList(input.beneficiaries),
      intendedBenefit:String(input.intendedBenefit || "").trim(), risks:cleanList(input.risks),
      affected:cleanList(input.affected), consent:input.consent === true, permission:input.permission === true,
      proportionate:input.proportionate === true, reversible:input.reversible === true,
      verification:String(input.verification || "").trim(), decision, outcome:null, createdAt:now, reviewedAt:null
    };
    return this.store.update({ type:"impact.assessed", assessmentId:assessment.id, status:decision.status }, (state) => {
      state.assessments.push(assessment);
      return assessment;
    });
  }

  async recordOutcome(id, { outcome, verified = false }) {
    return this.store.update({ type:"impact.outcomeRecorded", assessmentId:id, verified:Boolean(verified) }, (state) => {
      const assessment = state.assessments.find((item) => item.id === id);
      if (!assessment) throw new Error("évaluation introuvable");
      assessment.outcome = { summary:String(outcome || "").trim(), verified:Boolean(verified), at:new Date().toISOString() };
      assessment.reviewedAt = assessment.outcome.at;
      return assessment;
    });
  }

  async stats() {
    const state = await this.store.load();
    return {
      assessments:state.assessments.length,
      blocked:state.assessments.filter((item) => item.decision.status === "blocked").length,
      outcomes:state.assessments.filter((item) => item.outcome).length
    };
  }
}
