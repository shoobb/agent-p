import test from "node:test";
import assert from "node:assert/strict";
import { selectProject } from "../src/project-context.js";

test("le projet le plus précis est sélectionné pour un sous-répertoire", () => {
  const projects = [
    { label:"Parent", directory:"/work/app" },
    { label:"Enfant", directory:"/work/app/plugin" },
    { label:"Autre", directory:"/work/other" }
  ];
  assert.equal(selectProject("/work/app/plugin/src", projects).label, "Enfant");
  assert.equal(selectProject("/tmp", projects), null);
});
