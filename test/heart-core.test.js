import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { HeartStore } from "../src/heart/store.js";
import { HeartCore } from "../src/heart/core.js";

async function fixture(run) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "orion-heart-"));
  try {
    const heart = new HeartCore(new HeartStore(directory));
    await heart.seed();
    await run(heart);
  } finally { await rm(directory, { recursive:true, force:true }); }
}

test("HEART_CORE produit au plus trois impulsions", () => fixture(async (heart) => {
  const impulses = await heart.impulses("continuer le projet avec une architecture simple");
  assert.ok(impulses.length > 0 && impulses.length <= 3);
  assert.match(impulses.map((item) => item.text).join(" "), /léger|projet|continuité/i);
}));

test("une proposition ne modifie le cœur qu'après validation", () => fixture(async (heart) => {
  const before = await heart.stats();
  const proposal = await heart.propose({ target:"principles", value:"Tester chaque changement important.", reason:"Fiabilité", author:"test" });
  assert.equal((await heart.stats()).principles, before.principles);
  await heart.resolveProposal(proposal.id, "accept", "test");
  assert.equal((await heart.stats()).principles, before.principles + 1);
  await heart.revertLast("test");
  assert.equal((await heart.stats()).principles, before.principles);
}));

test("une expérience significative conserve sa racine mémoire", () => fixture(async (heart) => {
  await heart.observeEpisode({ prompt:"Nous avons créé le projet Pac J", answer:"Le jeu fonctionne.", cwd:"/tmp/Pac-J", memoryId:"memory-1" });
  const state = await heart.store.load();
  assert.equal(state.experiences.length, 1);
  assert.deepEqual(state.experiences[0].sourceMemoryIds, ["memory-1"]);
}));
