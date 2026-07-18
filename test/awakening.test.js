import test from "node:test";
import assert from "node:assert/strict";
import { buildWakeReview } from "../src/awakening/core.js";

test("l’examen privilégie un projet modifié et conserve l’incertitude", () => {
  const review = buildWakeReview({
    changedComponents:["AGENTS.md"],
    changedProjects:[{ name:"ORION" }],
    checks:[{ ok:true, file:"heart/state.json", error:null }],
    firstTask:"Une tâche de repli.",
    memoryIntegrity:{ ok:true, issues:[] }
  });
  assert.match(review.changes.join(" "), /AGENTS\.md/);
  assert.match(review.uncertainties.join(" "), /faits contextuels/);
  assert.equal(review.focus, "Reprendre le projet modifié le plus récemment : ORION.");
  assert.equal(review.focusSource, "changed-project");
});

test("l’examen utilise une tâche canonique sans inventer de priorité", () => {
  const review = buildWakeReview({
    changedComponents:[],
    changedProjects:[],
    checks:[{ ok:true, file:"heart/state.json", error:null }],
    firstTask:"Concevoir la capture de fin de session.",
    memoryIntegrity:{ ok:true, issues:[] }
  });
  assert.equal(review.changes[0], "Aucun changement détecté depuis le cycle précédent.");
  assert.equal(review.focus, "Concevoir la capture de fin de session.");
  assert.equal(review.focusSource, "memory/tasks.md");
});

test("l’examen expose une dégradation structurelle", () => {
  const review = buildWakeReview({
    changedComponents:[],
    changedProjects:[],
    checks:[{ ok:false, file:"organic/state.json", error:"JSON invalide" }],
    firstTask:null,
    memoryIntegrity:{ ok:false, issues:[{ id:"memoire-1", issue:"missing-source" }] }
  });
  assert.deepEqual(review.uncertainties, ["state.json : JSON invalide", "souvenir memoire-1 : missing-source"]);
  assert.equal(review.focusSource, "none");
});
