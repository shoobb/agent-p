import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { UnderstandingStore } from "../src/understanding/store.js";
import { UnderstandingCore } from "../src/understanding/core.js";

test("une compréhension conserve le doute et son historique", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "orion-understanding-"));
  try {
    const core = new UnderstandingCore(new UnderstandingStore(directory));
    const entry = await core.record({
      statement:"Une hypothèse initiale", evidence:["indice A"], counterEvidence:["indice B"],
      unknowns:["cause inconnue"], confidence:.6, provenance:["expérience 1"]
    });
    const revised = await core.revise(entry.id, {
      statement:"Une hypothèse révisée", confidence:.75, unknowns:["cause partiellement inconnue"]
    }, { reason:"nouvel indice", actor:"test" });
    assert.equal(revised.revisions.length, 1);
    assert.equal(revised.revisions[0].before.statement, "Une hypothèse initiale");
    assert.equal(revised.counterEvidence[0], "indice B");
    assert.equal((await core.stats()).revisions, 1);
  } finally {
    await rm(directory, { recursive:true, force:true });
  }
});
