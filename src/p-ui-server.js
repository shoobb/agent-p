import http from "node:http";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { buildContext } from "./context.js";
import { ROOT } from "./config.js";
import { CodexClient } from "./codex-client.js";
import { recordActivity } from "./activity.js";
import { agentCore } from "./agent/core.js";
import { tutoringCore } from "./tutoring/index.js";
import { buildAnticipationPrompt, shouldAnticipate } from "./anticipation.js";
import { recordConsequence, recentConsequences } from "./consequences.js";
import { ToolBudget } from "./tool-budget.js";

const PUBLIC_DIR = path.join(ROOT, "public-p");
const DIRECTORY_ROOT = homedir();
const ASSETS = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.css", ["app.css", "text/css; charset=utf-8"]],
  ["/face-v2.css", ["face-v2.css", "text/css; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/p.svg", ["p.svg", "image/svg+xml"]]
]);

function json(response, status, body) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 96_000) throw new Error("requête trop volumineuse");
  }
  return JSON.parse(body || "{}");
}

function itemDescription(item, phase) {
  if (item.type === "commandExecution") return [phase === "started" ? "Commande lancée" : "Commande terminée", item.command || "Exécution locale"];
  if (item.type === "fileChange") return [phase === "started" ? "Modification préparée" : "Fichiers modifiés", `${item.changes?.length || 0} changement(s)`];
  if (item.type === "mcpToolCall") return ["Outil connecté", `${item.server || "service"} · ${item.tool || "action"}`];
  if (item.type === "webSearch") return ["Recherche Web", "Collecte d’informations en cours"];
  return null;
}

export async function startP() {
  const codex = new CodexClient();
  const streams = new Set();
  const approvals = new Map();
  let threadId = null;
  let turnId = null;
  let memoryInjected = false;
  let activePrompt = "";
  let activeAnswer = "";
  let activeCwd = ROOT;
  let activeActions=[],permissionCount=0,activeAnticipation=false;
  let missionTurn=false;const externalBudget=new ToolBudget(5);

  const publish = (type, payload = {}) => {
    const frame = `data: ${JSON.stringify({ type, ...payload })}\n\n`;
    for (const stream of streams) stream.write(frame);
  };
  const feed = async (entry) => {
    const saved = await agentCore.record(entry);
    publish("feed", { event: saved.event });
    if (saved.budgetReached) {
      publish("agent-state", { state: saved.state });
      publish("budget-reached", { budget: saved.state.mission.budget });
      if (turnId && threadId) await codex.request("turn/interrupt", { threadId, turnId }).catch(() => {});
    }
    return saved;
  };

  codex.on("log", (text) => publish("log", { text }));
  codex.on("error", (error) => publish("error", { message: error.message }));
  codex.on("exit", (code) => publish("error", { message: `Codex s’est arrêté (${code}).` }));
  codex.on("request", (message) => {
    permissionCount+=1;
    approvals.set(String(message.id), message);
    publish("approval", { id: String(message.id), method: message.method, params: message.params });
    feed({ kind: "approval", level: "warning", title: "Autorisation nécessaire", detail: message.params?.reason || message.params?.command || "Une action attend ta décision." }).catch(() => {});
  });
  codex.on("notification", ({ method, params }) => {
    if (method === "item/agentMessage/delta") publish("delta", { text: params.delta });
    else if (method === "item/started" || method === "item/completed") {
      const phase = method === "item/started" ? "started" : "completed";
      if (phase === "completed" && params.item.type === "agentMessage" && params.item.phase === "final_answer") activeAnswer = params.item.text;
      publish("item", { phase, item: params.item });
      if(phase==="completed"&&["commandExecution","fileChange","mcpToolCall","webSearch"].includes(params.item.type))activeActions.push(params.item.type);
      if(phase==="completed"&&params.item.type==="mcpToolCall"&&!missionTurn){const count=externalBudget.consume();publish("external-budget",count);if(count.reached&&turnId&&threadId){publish("external-budget-reached",count);publish("error",{message:"Limite de 5 outils externes atteinte. Lance une mission bornée pour continuer."});agentCore.record({kind:"external-budget",level:"warning",title:"Conversation arrêtée",detail:"5 outils externes utilisés · passage en mission requis"}).then(saved=>publish("feed",{event:saved.event})).catch(()=>{});codex.request("turn/interrupt",{threadId,turnId}).catch(()=>{});}}
      const description = itemDescription(params.item, phase);
      if (description && phase === "completed") feed({ kind: params.item.type, level: "info", title: description[0], detail: description[1] }).catch(() => {});
    } else if (method === "turn/completed") {
      turnId = null;
      publish("done", { turn: params.turn });
      if (activePrompt) recordActivity({ prompt: activePrompt, answer: activeAnswer, cwd: activeCwd }).catch(() => {});
      if(activePrompt)recordConsequence({source:"P",intention:activePrompt,anticipated:activeAnticipation,permissions:permissionCount,actions:activeActions,result:activeAnswer}).catch(()=>{});
      agentCore.state().then((state) => {
        if (state.mode === "running") return agentCore.complete(activeAnswer || "Cycle terminé");
      }).then((saved) => { if (saved?.event) publish("feed", { event: saved.event }); }).catch(() => {});
      activePrompt = ""; activeAnswer = ""; activeActions=[];permissionCount=0;activeAnticipation=false;missionTurn=false;
    } else if (method === "error") publish("error", { message: params.error?.message || params.message || "Erreur Codex" });
  });

  async function ensureThread(cwd) {
    await codex.ready();
    if (threadId) return threadId;
    const result = await codex.request("thread/start", {
      cwd, runtimeWorkspaceRoots: [cwd], approvalPolicy: "on-request", sandbox: "workspace-write",
      serviceName: "P", ephemeral: false
    });
    threadId = result.thread.id;
    publish("thread", { threadId });
    return threadId;
  }

  async function startTurn(prompt, cwd, recordedPrompt = prompt) {
    const activeThread = await ensureThread(cwd);
    activePrompt = recordedPrompt; activeAnswer = ""; activeCwd = cwd;
    let text = prompt;
    if (tutoringCore.isFeedback(text)) { await tutoringCore.signal({feedback:text,source:"P",cwd}); text=`${tutoringCore.feedbackInstruction()}\n\nRetour de l’utilisateur : ${text}`; publish("tutoring",{status:"triggered"}); }
    if (!memoryInjected) {
      text = `${await buildContext({ cwd, query: text })}\n\n# Demande actuelle\n\n${text}`;
      memoryInjected = true;
    }
    const result = await codex.request("turn/start", { threadId: activeThread, input: [{ type: "text", text, text_elements: [] }] });
    turnId = result.turn?.id || null;
    return activeThread;
  }

  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://127.0.0.1");
      if (request.method === "GET" && ASSETS.has(url.pathname)) {
        const [file, type] = ASSETS.get(url.pathname);
        response.writeHead(200, { "content-type": type, "cache-control": "no-store" });
        response.end(await readFile(path.join(PUBLIC_DIR, file))); return;
      }
      if (request.method === "GET" && url.pathname === "/api/events") {
        response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
        response.write(`data: ${JSON.stringify({ type: "ready", threadId })}\n\n`);
        streams.add(response); request.once("close", () => streams.delete(response)); return;
      }
      if (request.method === "GET" && url.pathname === "/api/agent") {
        json(response, 200, { state: await agentCore.state(), events: await agentCore.events(80) }); return;
      }
      if (request.method === "GET" && url.pathname === "/api/directories") {
        const directory = path.resolve(url.searchParams.get("path") || DIRECTORY_ROOT);
        if (directory !== DIRECTORY_ROOT && !directory.startsWith(`${DIRECTORY_ROOT}${path.sep}`)) throw new Error("dossier hors de l’espace utilisateur");
        const entries = await readdir(directory, { withFileTypes: true });
        const directories = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith(".")).map((entry) => entry.name).sort((left, right) => left.localeCompare(right, "fr"));
        json(response, 200, { path: directory, parent: directory === DIRECTORY_ROOT ? null : path.dirname(directory), directories }); return;
      }
      if(request.method==="GET"&&url.pathname==="/api/consequences"){json(response,200,{entries:await recentConsequences()});return;}
      if (request.method === "GET" && url.pathname === "/api/tutoring") { json(response,200,{stats:await tutoringCore.stats(),active:await tutoringCore.lessons(),pending:await tutoringCore.lessons({status:"pending"})}); return; }
      if (request.method === "POST" && url.pathname === "/api/tutoring/propose") { json(response,201,await tutoringCore.propose(await readJson(request))); return; }
      if (request.method === "POST" && url.pathname === "/api/tutoring/resolve") { const {id,decision}=await readJson(request);json(response,200,await tutoringCore.resolve(id,decision));return; }
      if (request.method === "POST" && url.pathname === "/api/chat") {
        const body = await readJson(request);
        const prompt = String(body.prompt || "").trim();
        if (!prompt) throw new Error("écris d’abord un message");
        const cwd = path.resolve(String(body.cwd || homedir()));
        const anticipate=shouldAnticipate(prompt),text=anticipate?buildAnticipationPrompt(prompt,cwd):prompt;
        activeAnticipation=anticipate;
        if(anticipate){const saved=await agentCore.record({kind:"anticipation",level:"info",title:"Prévision automatique",detail:prompt});publish("feed",{event:saved.event});publish("anticipating",{active:true});}
        missionTurn=false;externalBudget.reset();await startTurn(text, cwd, prompt);
        json(response, 202, { ok: true, threadId }); return;
      }
      if (request.method === "POST" && url.pathname === "/api/mission/start") {
        const body = await readJson(request);
        const saved = await agentCore.start(body);
        publish("feed", { event: saved.event }); publish("agent-state", { state: saved.state });
        missionTurn=true;await startTurn(agentCore.missionPrompt(saved.state.mission), saved.state.mission.cwd);
        json(response, 202, { ok: true, state: saved.state }); return;
      }
      if (request.method === "POST" && url.pathname === "/api/mission/pause") {
        if (turnId && threadId) await codex.request("turn/interrupt", { threadId, turnId }).catch(() => {});
        const saved = await agentCore.pause();
        publish("feed", { event: saved.event }); publish("agent-state", { state: saved.state });
        json(response, 200, { ok: true, state: saved.state }); return;
      }
      if (request.method === "POST" && url.pathname === "/api/mission/resume") {
        const saved = await agentCore.resume();
        publish("feed", { event: saved.event }); publish("agent-state", { state: saved.state });
        missionTurn=true;await startTurn(agentCore.resumePrompt(saved.state.mission), saved.state.mission.cwd);
        json(response, 202, { ok: true, state: saved.state }); return;
      }
      if (request.method === "POST" && url.pathname === "/api/approval") {
        const { id, decision } = await readJson(request);
        const pending = approvals.get(String(id));
        if (!pending) throw new Error("autorisation expirée");
        codex.respond(pending.id, { decision: decision === "accept" ? "accept" : "decline" });
        approvals.delete(String(id));
        await feed({ kind: "approval-resolved", level: decision === "accept" ? "success" : "warning", title: decision === "accept" ? "Action autorisée" : "Action refusée", detail: "Décision enregistrée par P" });
        publish("approval-resolved", { id: String(id), decision }); json(response, 200, { ok: true }); return;
      }
      if (request.method === "POST" && url.pathname === "/api/new") {
        threadId = null; turnId = null; memoryInjected = false; publish("new-thread");
        json(response, 200, { ok: true }); return;
      }
      json(response, 404, { error: "introuvable" });
    } catch (error) { json(response, 400, { error: error.message }); }
  });

  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const url = `http://127.0.0.1:${server.address().port}`;
  console.log(`P : ${url}`);
  if (process.env.ORION_NO_OPEN !== "1") { const browser = spawn("xdg-open", [url], { detached: true, stdio: "ignore" }); browser.unref(); }
  const close = () => { codex.close(); server.close(); };
  process.once("SIGINT", close); process.once("SIGTERM", close);
}
