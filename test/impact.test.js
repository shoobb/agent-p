import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { ImpactStore } from "../src/impact/store.js";
import { ImpactCore, impactDecision } from "../src/impact/core.js";

test("la boussole bloque une action sans permission", () => {
  assert.deepEqual(impactDecision({ permission:false }), { status:"blocked", reason:"permission absente ou non établie" });
});

test("la boussole exige une révision pour un risque irréversible", () => {
  const result = impactDecision({ permission:true, consent:true, intendedBenefit:"aider", verification:"mesurer", risks:["préjudice"], reversible:false });
  assert.equal(result.status, "review");
});

test("une évaluation conserve aussi son résultat réel", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "orion-impact-"));
  try {
    const core = new ImpactCore(new ImpactStore(directory));
    const assessment = await core.assess({
      action:"amélioration locale", beneficiaries:["utilisateur"], intendedBenefit:"réduire une erreur",
      risks:[], affected:["utilisateur"], consent:true, permission:true, proportionate:true,
      reversible:true, verification:"exécuter les tests"
    });
    assert.equal(assessment.decision.status, "proceed-cautiously");
    await core.recordOutcome(assessment.id, { outcome:"tests réussis", verified:true });
    assert.deepEqual(await core.stats(), { assessments:1, blocked:0, outcomes:1 });
  } finally {
    await rm(directory, { recursive:true, force:true });
  }
});
