import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { AutonomyStore } from "../src/autonomy/store.js";
import { AutonomyCore, autonomyDecision } from "../src/autonomy/core.js";

test("les niveaux protègent le consentement et les garde-fous", () => {
  assert.equal(autonomyDecision({ category:"read-only" }).level, "autonomous");
  assert.equal(autonomyDecision({ category:"significant-memory", reversible:true }).level, "notify");
  assert.equal(autonomyDecision({ category:"external-write", external:true }).level, "approval");
  assert.equal(autonomyDecision({ category:"implicit-consent" }).level, "prohibited");
  assert.equal(autonomyDecision({ category:"inconnue" }).level, "approval");
});

test("une action sensible ne s’exécute qu’après validation", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "orion-autonomy-"));
  try {
    const core = new AutonomyCore(new AutonomyStore(directory));
    const decision = await core.evaluate({ category:"external-write", description:"publier", external:true });
    await assert.rejects(core.markExecuted(decision.id), /validation explicite/);
    await core.grant(decision.id, { actor:"user", note:"validation du test" });
    assert.equal((await core.markExecuted(decision.id)).executed, true);
  } finally {
    await rm(directory, { recursive:true, force:true });
  }
});

test("une action interdite reste impossible même avec une tentative d’accord", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "orion-autonomy-"));
  try {
    const core = new AutonomyCore(new AutonomyStore(directory));
    const decision = await core.evaluate({ category:"secret-capture" });
    await assert.rejects(core.grant(decision.id, { actor:"user" }), /interdite/);
  } finally {
    await rm(directory, { recursive:true, force:true });
  }
});
