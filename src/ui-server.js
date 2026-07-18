import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { buildContext } from "./context.js";
import { ROOT } from "./config.js";
import { CodexClient } from "./codex-client.js";
import { recordActivity } from "./activity.js";
import { ensureOrganicSeed, organicMemory } from "./organic/index.js";
import { ensureHeart, heartCore } from "./heart/index.js";
import { awakeningCore, ensureAwake } from "./awakening/core.js";
import { tutoringCore } from "./tutoring/index.js";
import { buildAnticipationPrompt, shouldAnticipate } from "./anticipation.js";
import { recordConsequence, recentConsequences } from "./consequences.js";
import { ToolBudget } from "./tool-budget.js";
import { generateSymbolicThought, symbolicThoughtStatus } from "./symbolic-thought.js";

const PUBLIC_DIR = path.join(ROOT, "public");
const assets = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/app.css", ["app.css", "text/css; charset=utf-8"]],
  ["/face-gags.css", ["face-gags.css", "text/css; charset=utf-8"]],
  ["/thought-stream.css", ["thought-stream.css", "text/css; charset=utf-8"]],
  ["/thought-calligraphy.css", ["thought-calligraphy.css", "text/css; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]]
]);

function json(response, status, body) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 64_000) throw new Error("requête trop volumineuse");
  }
  return JSON.parse(body || "{}");
}

export async function startUi() {
  const codex = new CodexClient();
  const streams = new Set();
  const approvals = new Map();
  let threadId = null;
  let memoryInjected = false;
  let activePrompt = "";
  let activeAnswer = "";
  let activeCwd = ROOT;
  let activeActions = [], permissionCount = 0, activeAnticipation = false;
  let turnId=null; const externalBudget=new ToolBudget(5);

  const publish = (type, payload = {}) => {
    const frame = `data: ${JSON.stringify({ type, ...payload })}\n\n`;
    for (const stream of streams) stream.write(frame);
  };

  codex.on("log", (text) => publish("log", { text }));
  codex.on("error", (error) => publish("error", { message: error.message }));
  codex.on("exit", (code) => publish("error", { message: `Codex s’est arrêté (${code}).` }));
  codex.on("request", (message) => {
    permissionCount += 1;
    approvals.set(String(message.id), message);
    publish("approval", { id: String(message.id), method: message.method, params: message.params });
  });
  codex.on("notification", ({ method, params }) => {
    if (method === "item/agentMessage/delta") publish("delta", { text: params.delta });
    else if (method === "item/started") publish("item", { phase: "started", item: params.item });
    else if (method === "item/completed") {
      if (["commandExecution","fileChange","mcpToolCall","webSearch"].includes(params.item.type)) activeActions.push(params.item.type);
      if(params.item.type==="mcpToolCall"){
        const count=externalBudget.consume();publish("external-budget",count);
        if(count.reached&&turnId&&threadId){publish("external-budget-reached",count);publish("error",{message:"Limite de 5 outils externes atteinte. Poursuis dans une mission P bornée."});codex.request("turn/interrupt",{threadId,turnId}).catch(()=>{});}
      }
      if (params.item.type === "agentMessage" && params.item.phase === "final_answer") activeAnswer = params.item.text;
      publish("item", { phase: "completed", item: params.item });
    } else if (method === "turn/completed") {
      turnId=null;
      publish("done", { turn: params.turn });
      if (activePrompt) recordActivity({ prompt: activePrompt, answer: activeAnswer, cwd: activeCwd })
        .catch((error) => publish("log", { text: `Mémoire : ${error.message}` }));
      if (activePrompt) recordConsequence({source:"ORION",intention:activePrompt,anticipated:activeAnticipation,permissions:permissionCount,actions:activeActions,result:activeAnswer}).catch(()=>{});
      activePrompt = "";
      activeAnswer = "";
      activeActions=[];permissionCount=0;activeAnticipation=false;
    }
    else if (method === "error") publish("error", { message: params.error?.message || params.message || "Erreur Codex" });
  });

  async function ensureThread(cwd) {
    await codex.ready();
    if (threadId) return threadId;
    const result = await codex.request("thread/start", {
      cwd,
      runtimeWorkspaceRoots: [cwd],
      approvalPolicy: "on-request",
      sandbox: "workspace-write",
      serviceName: "ORION",
      ephemeral: false
    });
    threadId = result.thread.id;
    publish("thread", { threadId });
    return threadId;
  }

  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://127.0.0.1");
      if (request.method === "GET" && assets.has(url.pathname)) {
        const [file, type] = assets.get(url.pathname);
        response.writeHead(200, { "content-type": type, "cache-control": "no-store" });
        response.end(await readFile(path.join(PUBLIC_DIR, file)));
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/events") {
        response.writeHead(200, {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive"
        });
        response.write(`data: ${JSON.stringify({ type: "ready", threadId })}\n\n`);
        streams.add(response);
        request.once("close", () => streams.delete(response));
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/context") {
        json(response, 200, { context: await buildContext() });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/consequences") { json(response,200,{entries:await recentConsequences()});return; }
      if(request.method==="GET"&&url.pathname==="/api/symbolic-thought"){json(response,200,await symbolicThoughtStatus());return;}
      if(request.method==="POST"&&url.pathname==="/api/symbolic-thought"){const{mood="idle"}=await readJson(request);json(response,201,await generateSymbolicThought(String(mood)));return;}
      if (request.method === "GET" && url.pathname === "/api/memory/status") {
        await ensureOrganicSeed();
        json(response, 200, await organicMemory.stats());
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/heart/status") {
        await ensureHeart();
        const [stats, heartbeat] = await Promise.all([heartCore.stats(), heartCore.heartbeat()]);
        json(response, 200, { stats, heartbeat });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/awakening/status") {
        await ensureAwake();
        json(response, 200, await awakeningCore.status());
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/tutoring") { json(response,200,{stats:await tutoringCore.stats(),active:await tutoringCore.lessons(),pending:await tutoringCore.lessons({status:"pending"})}); return; }
      if (request.method === "POST" && url.pathname === "/api/tutoring/propose") { json(response,201,await tutoringCore.propose(await readJson(request))); return; }
      if (request.method === "POST" && url.pathname === "/api/tutoring/resolve") { const {id,decision}=await readJson(request);json(response,200,await tutoringCore.resolve(id,decision));return; }
      if (request.method === "POST" && url.pathname === "/api/chat") {
        const { prompt = "", cwd = ROOT } = await readJson(request);
        if (!String(prompt).trim()) throw new Error("écris d’abord un message");
        const activeThread = await ensureThread(path.resolve(String(cwd)));
        activePrompt = String(prompt).trim();
        activeAnswer = "";
        activeCwd = path.resolve(String(cwd));
        const anticipate=shouldAnticipate(prompt);
        activeAnticipation=anticipate;
        let text = anticipate ? buildAnticipationPrompt(prompt,cwd) : String(prompt).trim();
        if (anticipate) publish("anticipating",{active:true});
        if (tutoringCore.isFeedback(text)) { await tutoringCore.signal({feedback:text,source:"ORION",cwd}); text=`${tutoringCore.feedbackInstruction()}\n\nRetour de l’utilisateur : ${text}`; publish("tutoring",{status:"triggered"}); }
        if (!memoryInjected) {
          text = `${await buildContext({ cwd, query: text })}\n\n# Demande actuelle\n\n${text}`;
          memoryInjected = true;
        }
        externalBudget.reset();
        const turn=await codex.request("turn/start", {
          threadId: activeThread,
          input: [{ type: "text", text, text_elements: [] }]
        });
        turnId=turn.turn?.id||null;
        json(response, 202, { ok: true, threadId: activeThread });
        return;
      }
      if (request.method === "POST" && url.pathname === "/api/approval") {
        const { id, decision } = await readJson(request);
        const pending = approvals.get(String(id));
        if (!pending) throw new Error("autorisation expirée");
        const accepted = decision === "accept";
        const result = pending.method === "item/commandExecution/requestApproval"
          ? { decision: accepted ? "accept" : "decline" }
          : pending.method === "item/fileChange/requestApproval"
            ? { decision: accepted ? "accept" : "decline" }
            : { decision: accepted ? "accept" : "decline" };
        codex.respond(pending.id, result);
        approvals.delete(String(id));
        publish("approval-resolved", { id: String(id), decision });
        json(response, 200, { ok: true });
        return;
      }
      if (request.method === "POST" && url.pathname === "/api/new") {
        threadId = null;
        memoryInjected = false;
        publish("new-thread");
        json(response, 200, { ok: true });
        return;
      }
      json(response, 404, { error: "introuvable" });
    } catch (error) {
      json(response, 400, { error: error.message });
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}`;
  console.log(`Interface ORION : ${url}`);
  if (process.env.ORION_NO_OPEN !== "1") {
    const browser = spawn("xdg-open", [url], { detached: true, stdio: "ignore" });
    browser.unref();
  }
  const close = () => { codex.close(); server.close(); };
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}
