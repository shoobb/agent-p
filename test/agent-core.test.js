import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { AgentCore } from "../src/agent/core.js";

test("une mission P est persistée, bornée et journalisée", async () => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), "p-agent-"));
  const core = new AgentCore({ dataDir });
  const started = await core.start({ objective: "Tester Pac J", budget: 999, permissions: { external: false } });
  assert.equal(started.state.mode, "running");
  assert.equal(started.state.mission.budget, 100);
  assert.equal(started.state.mission.actionsUsed, 0);
  assert.equal(started.state.mission.permissions.destructive, false);
  assert.match(core.missionPrompt(started.state.mission), /mode agent supervisé/);
  await core.pause();
  assert.equal((await core.state()).mode, "paused");
  await core.resume();
  assert.equal((await core.state()).mode, "running");
  assert.equal((await core.events()).length, 3);
});

test("le budget interrompt une mission et une conversation libre ne réutilise pas son identifiant", async () => {
  const dataDir = await mkdtemp(path.join(os.tmpdir(), "p-budget-"));
  const core = new AgentCore({ dataDir });
  const started = await core.start({ objective: "Deux actions", budget: 2 });
  const first = await core.record({ kind: "mcpToolCall", title: "Action 1" });
  assert.equal(first.state.mission.actionsUsed, 1);
  assert.equal(first.budgetReached, false);
  const second = await core.record({ kind: "commandExecution", title: "Action 2" });
  assert.equal(second.state.mode, "paused");
  assert.equal(second.budgetReached, true);
  await core.complete();
  const free = await core.record({ kind: "mcpToolCall", title: "Conversation libre" });
  assert.equal(free.event.missionId, null);
  assert.equal(free.state.mission.id, started.state.mission.id);
});
