import test from "node:test";
import assert from "node:assert/strict";
import { buildContext } from "../src/context.js";

test("buildContext produit un contexte borné et identifiable", async () => {
  const context = await buildContext({ cwd: "/tmp/projet", now: new Date("2026-07-09T12:00:00Z") });
  assert.match(context, /Contexte de démarrage ORION/);
  assert.match(context, /WAKING-0X — éveil logiciel/);
  assert.match(context, /\/tmp\/projet/);
  assert.ok(context.length <= 24_100);
});
