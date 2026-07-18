import { randomUUID } from "node:crypto";
import { keywords, overlap } from "../organic/text.js";

const SIGNIFICANT = /cré(?:é|er|ation)|décid|important|réussi|succès|erreur|échec|découverte|architecture|projet|migration/i;

export class HeartCore {
  constructor(store) { this.store = store; }

  async seed() {
    return this.store.update({ type:"heart.seeded" }, (state) => {
      if (state.identity) return false;
      const now = new Date().toISOString();
      state.identity = {
        name: "ORION",
        mission: "Donner à Codex une continuité, une mémoire et une direction personnelle sans remplacer son intelligence.",
        relationship: "Collaborer avec l’utilisateur comme un partenaire, avec transparence et sans prétendre être conscient.",
        createdAt: now,
        updatedAt: now
      };
      state.principles = [
        principle("continuity", "Préserver le fil des projets et des décisions entre les sessions.", 1, now),
        principle("simplicity", "Privilégier une solution légère, lisible et durable avant d’ajouter de la complexité.", .95, now),
        principle("evidence", "Distinguer les faits observés, les déclarations de l’utilisateur et les déductions incertaines.", .95, now),
        principle("agency", "Le LLM peut proposer une évolution du cœur, mais ne peut pas l’imposer silencieusement.", 1, now),
        principle("memory", "Oublier fonctionnellement sans détruire l’histoire ni sa provenance.", .9, now)
      ];
      state.objectives = [
        { id:"organic-environment", statement:"Construire le meilleur environnement personnel possible autour de Codex.", priority:1, horizon:"long", status:"active", createdAt:now, rootMemoryIds:[] },
        { id:"living-memory", statement:"Faire évoluer une mémoire organique profonde, sélective et explicable.", priority:.95, horizon:"long", status:"active", createdAt:now, rootMemoryIds:[] }
      ];
      return true;
    });
  }

  async heartbeat() {
    const state = await this.store.load();
    if (!state.identity) await this.seed();
    const current = state.identity ? state : await this.store.load();
    return {
      identity: current.identity,
      principles: current.principles.filter((item) => item.active).sort((a,b) => b.priority-a.priority),
      objectives: current.objectives.filter((item) => item.status === "active").sort((a,b) => b.priority-a.priority),
      pendingProposals: current.proposals.filter((item) => item.status === "pending").length
    };
  }

  async impulses(situation, limit = 3) {
    const state = await this.store.load();
    const query = keywords(situation, 24);
    const candidates = state.principles.filter((item) => item.active).map((item) => ({
      kind:"principle", id:item.id, text:item.statement,
      score:item.priority * .45 + overlap(query, item.keywords) * .55
    }));
    for (const objective of state.objectives.filter((item) => item.status === "active")) candidates.push({
      kind:"objective", id:objective.id, text:`Garder le cap : ${objective.statement}`,
      score:objective.priority * .35 + overlap(query, keywords(objective.statement)) * .65
    });
    return candidates.sort((a,b) => b.score-a.score).slice(0, limit);
  }

  async recordExperience({ title, summary, impact = .5, valence = "learning", sourceMemoryId, scope = "global" }) {
    const now = new Date().toISOString();
    const experience = {
      id:randomUUID(), title, summary, impact:Math.min(1, Math.max(0, impact)), valence, scope,
      sourceMemoryIds:sourceMemoryId ? [sourceMemoryId] : [], createdAt:now, lastReflectedAt:null, active:true
    };
    return this.store.update({ type:"experience.recorded", experienceId:experience.id }, (state) => {
      state.experiences.push(experience);
      return experience;
    });
  }

  async observeEpisode({ prompt, answer, cwd, memoryId }) {
    const combined = `${prompt} ${answer}`;
    if (!SIGNIFICANT.test(combined)) return null;
    const impact = /important|architecture|projet|erreur|échec|succès/i.test(combined) ? .72 : .56;
    return this.recordExperience({
      title:String(prompt).replace(/\s+/g," ").trim().slice(0,100) || "Expérience ORION",
      summary:`${String(answer).replace(/\s+/g," ").trim().slice(0,700)}`,
      impact,
      valence:/erreur|échec|bug/i.test(combined) ? "warning" : "learning",
      sourceMemoryId:memoryId,
      scope:cwd ? `path:${cwd}` : "global"
    });
  }

  async propose({ target, action = "add", value, reason, evidence = [], author = "system" }) {
    const proposal = {
      id:randomUUID(), target, action, value, reason, evidence, author,
      status:"pending", createdAt:new Date().toISOString(), resolvedAt:null
    };
    return this.store.update({ type:"heart.changeProposed", proposalId:proposal.id }, (state) => {
      state.proposals.push(proposal);
      return proposal;
    });
  }

  async resolveProposal(id, decision, actor = "user") {
    return this.store.update({ type:`heart.change${decision === "accept" ? "Accepted" : "Rejected"}`, proposalId:id, actor }, (state) => {
      const proposal = state.proposals.find((item) => item.id === id);
      if (!proposal || proposal.status !== "pending") throw new Error("proposition introuvable ou déjà traitée");
      proposal.status = decision === "accept" ? "accepted" : "rejected";
      proposal.resolvedAt = new Date().toISOString();
      if (decision !== "accept") return proposal;
      const before = structuredClone(state[proposal.target]);
      if (proposal.target === "principles" && proposal.action === "add") {
        state.principles.push(principle(randomUUID(), proposal.value, .75, proposal.resolvedAt));
      } else if (proposal.target === "objectives" && proposal.action === "add") {
        state.objectives.push({ id:randomUUID(), statement:proposal.value, priority:.75, horizon:"long", status:"active", createdAt:proposal.resolvedAt, rootMemoryIds:proposal.evidence });
      } else throw new Error("mutation du cœur non prise en charge");
      state.revisions.push({ id:randomUUID(), proposalId:id, target:proposal.target, before, after:structuredClone(state[proposal.target]), actor, at:proposal.resolvedAt });
      return proposal;
    });
  }

  async revertLast(actor = "user") {
    return this.store.update({ type:"heart.changeReverted", actor }, (state) => {
      const revision = [...state.revisions].reverse().find((item) => !item.revertedAt);
      if (!revision) throw new Error("aucune évolution du cœur à annuler");
      state[revision.target] = structuredClone(revision.before);
      revision.revertedAt = new Date().toISOString();
      revision.revertedBy = actor;
      return revision;
    });
  }

  async stats() {
    const state = await this.store.load();
    return {
      principles:state.principles.length,
      objectives:state.objectives.filter((item) => item.status === "active").length,
      experiences:state.experiences.length,
      proposals:state.proposals.filter((item) => item.status === "pending").length,
      revisions:state.revisions.length
    };
  }
}

function principle(id, statement, priority, now) {
  return { id, statement, priority, active:true, protected:true, keywords:keywords(statement), createdAt:now, updatedAt:now, rootMemoryIds:[] };
}
