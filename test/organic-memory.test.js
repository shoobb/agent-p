import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { MemoryStore } from "../src/organic/store.js";
import { OrganicMemory, epistemicStatus } from "../src/organic/engine.js";

test("le statut épistémique respecte la provenance", () => {
  assert.equal(epistemicStatus({ source:{ kind:"observed" } }), "verified");
  assert.equal(epistemicStatus({ source:{ kind:"declared" } }), "declared");
  assert.equal(epistemicStatus({ source:{ kind:"inferred" } }), "probable");
  assert.equal(epistemicStatus({ source:{ kind:"observed" }, epistemicStatus:"symbolic" }), "symbolic");
  assert.equal(epistemicStatus({ epistemicStatus:"verified" }), "unknown");
});

test("la mémoire organique crée, relie et réveille les souvenirs pertinents", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "orion-memory-"));
  try {
    const memory = new OrganicMemory(new MemoryStore(directory));
    await memory.remember({ title:"Pac J", summary:"Jeu arcade en trois niveaux", category:"project", scope:"project:pac-j", confidence:1 });
    await memory.remember({ title:"Labyrinthe", summary:"Le plateau du jeu Pac J", category:"design", scope:"project:pac-j" });
    await memory.remember({ title:"Serveur", summary:"Machine Ubuntu", category:"system", scope:"machine" });

    const recalled = await memory.recall("le jeu Pac J", { scope:"project:pac-j" });
    assert.equal(recalled[0].memory.title, "Pac J");
    assert.ok((await memory.stats()).links >= 1);
    assert.equal(recalled[0].memory.source.kind, "inferred");
    assert.equal(recalled[0].memory.epistemicStatus, "probable");
    assert.equal((await memory.auditIntegrity()).ok, true);
  } finally {
    await rm(directory, { recursive:true, force:true });
  }
});

test("un souvenir protégé ne s'endort pas", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "orion-memory-"));
  try {
    const memory = new OrganicMemory(new MemoryStore(directory));
    await memory.remember({ title:"Identité", summary:"ORION prépare Codex", protected:true, importance:1 });
    const result = await memory.maintain(new Date("2099-01-01"));
    assert.equal(result.changes.length, 0);
    assert.equal((await memory.stats()).active, 1);
  } finally {
    await rm(directory, { recursive:true, force:true });
  }
});

test("le rappel strict isole les projets tout en gardant la portée globale", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "orion-memory-"));
  try {
    const memory = new OrganicMemory(new MemoryStore(directory));
    await memory.remember({ title:"ORION", summary:"architecture commune", scope:"project:ORION" });
    await memory.remember({ title:"Pac J", summary:"architecture commune", scope:"project:Pac-J" });
    await memory.remember({ title:"Principe", summary:"architecture commune", scope:"global" });
    const recalled = await memory.recall("architecture commune", { scope:"project:ORION", strictScope:true });
    assert.deepEqual(recalled.map((item) => item.memory.title).sort(), ["ORION", "Principe"]);
  } finally {
    await rm(directory, { recursive:true, force:true });
  }
});
