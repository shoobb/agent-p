import { buildContext } from "./context.js";
import { launchCodex } from "./launcher.js";
import { remember } from "./memory.js";
import { ROOT } from "./config.js";
import { accessSync, constants } from "node:fs";
import { cp } from "node:fs/promises";
import path from "node:path";
import { startUi } from "./ui-server.js";
import { startP } from "./p-ui-server.js";
import { ensureOrganicSeed, organicMemory } from "./organic/index.js";
import { ensureHeart, heartCore } from "./heart/index.js";
import { awakeningCore, ensureAwake } from "./awakening/core.js";
import { ensureUnderstandingSeed, understandingCore } from "./understanding/index.js";
import { impactCore } from "./impact/index.js";
import { autonomyCore } from "./autonomy/index.js";
import { ensurePredictionSeed, predictionCore } from "./predictions/index.js";
import { continuityCore } from "./continuity/index.js";

const HELP = `ORION — mémoire de démarrage pour Codex

Usage:
  orion [prompt]                 Génère le contexte et lance Codex
  orion resume [prompt]          Reprend la dernière session du répertoire
  orion context                  Affiche le contexte généré
  orion remember <type> <texte>  Ajoute une information à la mémoire
  orion memory status             Affiche l'état de la mémoire organique
  orion memory maintain           Lance son cycle de maintenance
  orion heart status              Affiche l'état de HEART_CORE
  orion heart proposals           Liste les évolutions proposées
  orion heart approve <id>        Valide une évolution du cœur
  orion heart reject <id>         Refuse une évolution du cœur
  orion heart revert              Annule la dernière évolution validée
  orion wake                      Exécute un nouveau cycle WAKING-0X
  orion wake status               Affiche le dernier rapport d’éveil
  orion understanding status      Affiche l’état du carnet de compréhension
  orion impact status             Affiche l’état de la boussole d’impact
  orion autonomy status           Affiche l’état de l’autonomie sous tutelle
  orion predictions status        Affiche l’état du journal des prédictions
  orion continuity snapshot       Crée le manifeste de continuité
  orion continuity verify         Vérifie une sauvegarde ou restauration
  orion setup                     Crée votre mémoire locale depuis le modèle
  orion ui                       Ouvre l'interface graphique Matrix
  orion p                        Ouvre P, l'interface du mode agent
  orion doctor                   Vérifie l'environnement
  orion help

Types: identity, projects, decisions, tasks, journal`;

export async function main(args) {
  const [command, ...rest] = args;
  if (command === "help" || command === "--help" || command === "-h") {
    console.log(HELP);
    return;
  }
  if (command === "context") {
    console.log(await buildContext());
    return;
  }
  if (command === "setup") {
    await cp(path.join(ROOT, "memory.example"), path.join(ROOT, "memory"), { recursive: true, errorOnExist: true });
    console.log("Mémoire locale créée dans memory/.");
    return;
  }
  if (command === "remember") {
    const [scope, ...words] = rest;
    await remember(scope, words.join(" "));
    console.log(`Information ajoutée à ${scope}.`);
    return;
  }
  if (command === "memory") {
    await ensureOrganicSeed();
    if (rest[0] === "maintain") console.log(await organicMemory.maintain());
    else console.log(await organicMemory.stats());
    return;
  }
  if (command === "heart") {
    await ensureHeart();
    const [action = "status", id] = rest;
    if (action === "approve" || action === "reject") {
      console.log(await heartCore.resolveProposal(id, action === "approve" ? "accept" : "reject"));
    } else if (action === "revert") {
      console.log(await heartCore.revertLast());
    } else if (action === "proposals") {
      const state = await heartCore.store.load();
      console.log(state.proposals.filter((item) => item.status === "pending"));
    } else console.log(await heartCore.stats());
    return;
  }
  if (command === "wake") {
    console.log(rest[0] === "status" ? await awakeningCore.status() : await awakeningCore.wake());
    return;
  }
  if (command === "understanding") {
    await ensureUnderstandingSeed();
    console.log(rest[0] === "list" ? await understandingCore.active() : await understandingCore.stats());
    return;
  }
  if (command === "impact") {
    console.log(await impactCore.stats());
    return;
  }
  if (command === "autonomy") {
    console.log(await autonomyCore.stats());
    return;
  }
  if (command === "predictions") {
    await ensurePredictionSeed(); console.log(rest[0] === "list" ? await predictionCore.pending() : await predictionCore.stats()); return;
  }
  if(command==="continuity"){console.log(rest[0]==="snapshot"?await continuityCore.snapshot():await continuityCore.verify());return;}
  if (command === "doctor") {
    console.log(`ORION: ${ROOT}`);
    console.log(`Node.js: ${process.version}`);
    accessSync("/usr/local/bin/codex", constants.X_OK);
    console.log("Codex: /usr/local/bin/codex (exécutable)");
    return;
  }
  if (command === "ui") {
    await ensureAwake();
    await startUi();
    return;
  }
  if (command === "p") {
    await ensureAwake();
    await startP();
    return;
  }

  const resume = command === "resume";
  const prompt = (resume ? rest : args).join(" ");
  const context = await buildContext({ query: prompt });
  process.exitCode = await launchCodex({ context, prompt, resume });
}
