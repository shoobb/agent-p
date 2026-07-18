const chat = document.querySelector("#chat");
const prompt = document.querySelector("#prompt");
const send = document.querySelector("#send");
const activity = document.querySelector("#activity");
let assistantBubble = null;
let busy = false;
const face = document.querySelector("#orion-face"); let speakingTimer;
function setFace(mood, detail) { face.dataset.mood=mood; const labels={idle:"PRÉSENT",listening:"ATTENTIF",thinking:"RÉFLEXION",working:"EN ACTION",speaking:"JE PARLE",waiting:"J’ATTENDS",success:"ACCOMPLI",alert:"ALERTE",curious:"CURIEUX",surprised:"SURPRIS",embarrassed:"OUPS"}; document.querySelector("#face-label").textContent=labels[mood]||labels.idle; document.querySelector("#face-detail").textContent=detail||"Je suis à l’écoute"; }

fetch("/api/awakening/status").then((response) => response.json()).then((state) => {
  document.querySelector("#wake-label").textContent = state.status === "awake" ? `WAKING-0X · ÉVEIL #${String(state.wakeCount).padStart(5,"0")}` : "WAKING-0X · MODE DÉGRADÉ";
}).catch(() => { document.querySelector("#wake-label").textContent = "WAKING-0X · INDISPONIBLE"; });

function escapeText(value) { return String(value ?? ""); }
function scrollDown() { chat.scrollTop = chat.scrollHeight; }
function setBusy(value) {
  busy = value;
  send.disabled = value;
  activity.classList.toggle("busy", value);
  activity.lastChild.textContent = value ? " TRAITEMENT" : " PRÊT";
  setFace(value ? "thinking" : "idle", value ? "J’examine ta demande" : "Je suis à l’écoute");
}
function removeWelcome() { document.querySelector(".welcome")?.remove(); }
function addMessage(role, text = "") {
  removeWelcome();
  const article = document.createElement("article");
  article.className = `message ${role}`;
  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = role === "user" ? "VOUS" : "ORION · CODEX";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  article.append(meta, bubble);
  chat.append(article);
  scrollDown();
  return bubble;
}
function addEvent(text, done = false) {
  const element = document.createElement("div");
  element.className = `event${done ? " done" : ""}`;
  element.textContent = text;
  chat.append(element);
  scrollDown();
}

async function submit() {
  const text = prompt.value.trim();
  if (!text || busy) return;
  addMessage("user", text);
  setFace("listening","Je reçois ton message");
  prompt.value = "";
  prompt.style.height = "auto";
  assistantBubble = null;
  setBusy(true);
  const response = await fetch("/api/chat", {
    method:"POST", headers:{ "content-type":"application/json" },
    body:JSON.stringify({ prompt:text })
  });
  const data = await response.json();
  if (!response.ok) { addEvent(`Erreur : ${data.error}`); setBusy(false); }
}

function describeItem(item, phase) {
  if (item.type === "commandExecution") return `${phase === "started" ? "Exécution" : "Commande terminée"} : ${item.command}`;
  if (item.type === "fileChange") return `${phase === "started" ? "Modification" : "Fichiers modifiés"} : ${item.changes?.length || 0} changement(s)`;
  if (item.type === "mcpToolCall") return `Outil ${item.server} · ${item.tool}`;
  if (item.type === "webSearch") return "Recherche sur le Web";
  return null;
}

const events = new EventSource("/api/events");
events.onmessage = ({ data }) => {
  const event = JSON.parse(data);
  if (event.type === "delta") {
    setFace("speaking","Je te réponds"); clearTimeout(speakingTimer); speakingTimer=setTimeout(()=>busy&&setFace("thinking","Je poursuis ma réflexion"),700);
    if (!assistantBubble) assistantBubble = addMessage("assistant");
    assistantBubble.textContent += event.text;
    scrollDown();
  } else if (event.type === "item") {
    const text = describeItem(event.item, event.phase);
    if (text) { addEvent(text, event.phase === "completed"); setFace(event.phase === "started" ? "working" : "thinking", text); }
  } else if (event.type === "done") {
    setBusy(false); assistantBubble = null; setFace("success","Le cycle est terminé"); setTimeout(()=>setFace("idle"),1800);
  } else if (event.type === "thread") {
    document.querySelector("#thread-label").textContent = event.threadId;
  } else if (event.type === "approval") {
    setFace("waiting","Ta décision est nécessaire");
    showApproval(event);
  } else if (event.type === "error") {
    addEvent(`Erreur Codex : ${event.message}`); setBusy(false); setFace("alert",event.message);
  } else if (event.type === "tutoring") {
    setFace("waiting","Mode tutorat : j’écoute ta correction");
  } else if (event.type === "anticipating") {
    setFace("thinking","J’anticipe sans agir"); addEvent("◇ ANTICIPER · prévision sans exécution");
  }
};
events.onerror = () => { activity.lastChild.textContent = " DÉCONNECTÉ"; };
function idleLife(){if(!busy&&face.dataset.mood==="idle"){face.classList.add("glance");setTimeout(()=>face.classList.remove("glance"),900);}setTimeout(idleLife,3500+Math.random()*5000)}idleLife();
const bug=document.querySelector("#pixel-bug"),sneeze=document.querySelector("#code-sneeze");
function codeSneeze(){sneeze.replaceChildren(...["0","1","λ","⌁","+","//","◇"].map((char,index)=>{const bit=document.createElement("i");bit.textContent=char;bit.style.setProperty("--x",`${(index-3)*15}px`);bit.style.setProperty("--y",`${-18-Math.random()*28}px`);return bit;}));face.classList.add("sneezing");setTimeout(()=>face.classList.remove("sneezing"),950);}
function bugVisit(){if(busy||face.dataset.mood!=="idle"||matchMedia("(prefers-reduced-motion: reduce)").matches)return scheduleBug();face.classList.add("bug-visit");setFace("curious","C’est quoi, ce petit truc…");setTimeout(()=>{if(!busy){codeSneeze();setFace("surprised","ATCHOUM.EXE");}},4100);setTimeout(()=>{if(!busy){face.classList.add("crooked");setFace("embarrassed","Hum… tout va bien.");}},5000);setTimeout(()=>{face.classList.remove("bug-visit","crooked");setFace(busy?"thinking":"idle",busy?"Je poursuis notre échange":undefined);scheduleBug();},6800);}
function scheduleBug(){setTimeout(bugVisit,45000+Math.random()*55000)}scheduleBug();
const thoughtBox=document.querySelector(".thought-stream");
let symbolTimers=[];
function expressSymbols(symbols){symbolTimers.forEach(clearTimeout);symbolTimers=[];symbols.forEach((symbol,index)=>symbolTimers.push(setTimeout(()=>{face.dataset.symbol=symbol;},index*2200)));symbolTimers.push(setTimeout(()=>{delete face.dataset.symbol;},symbols.length*2200+1200));}
function showThought(data){const entry=data.entry||data.entries?.at(-1);if(!entry)return;thoughtBox.classList.add("changing");setTimeout(()=>{document.querySelector("#thought-symbols").textContent=entry.symbols.join(" · ");document.querySelector("#thought-translation").textContent=entry.translation;document.querySelector("#thought-attitude").textContent=data.attitude.label;face.dataset.attitude=data.attitude.label;expressSymbols(entry.symbols);thoughtBox.classList.remove("changing");},260);}
async function generateThought(){try{const response=await fetch("/api/symbolic-thought",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({mood:face.dataset.mood||"idle"})});showThought(await response.json());}catch{}}
fetch("/api/symbolic-thought").then(response=>response.json()).then(showThought).catch(()=>{});setInterval(generateThought,15000);setTimeout(generateThought,1200);

function showApproval(event) {
  const fragment = document.querySelector("#approval-template").content.cloneNode(true);
  const card = fragment.querySelector(".approval");
  card.dataset.id = event.id;
  card.querySelector("p").textContent = event.params.command || event.params.reason || "Codex demande l’autorisation de continuer.";
  card.querySelectorAll("button").forEach((button) => button.addEventListener("click", async () => {
    await fetch("/api/approval", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({ id:event.id, decision:button.dataset.decision }) });
    card.classList.add("resolved");
  }));
  chat.append(fragment); scrollDown();
}

send.addEventListener("click",submit);
prompt.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(); }
});
prompt.addEventListener("input", () => { prompt.style.height="auto"; prompt.style.height=`${prompt.scrollHeight}px`; });
document.querySelector("#new-chat").addEventListener("click", async () => {
  await fetch("/api/new", { method:"POST" });
  chat.replaceChildren();
  addMessage("assistant", "Nouvelle session initialisée. La mémoire ORION sera injectée avec ton prochain message.");
  document.querySelector("#thread-label").textContent = "Nouvelle conversation";
});
const drawer = document.querySelector("#memory");
document.querySelector("#memory-toggle").addEventListener("click", async () => {
  drawer.classList.remove("hidden");
  document.querySelector("#drawer-title").textContent = "// MÉMOIRE ACTIVE";
  const [data, health] = await Promise.all([
    fetch("/api/context").then((response) => response.json()),
    fetch("/api/memory/status").then((response) => response.json())
  ]);
  document.querySelector("#context").textContent = data.context || data.error;
  document.querySelector("#memory-health").innerHTML = [
    [health.memories,"SOUVENIRS"], [health.links,"LIENS"], [health.active,"ACTIFS"], [health.dormant,"DORMANTS"]
  ].map(([value,label]) => `<span><b>${value}</b>${label}</span>`).join("");
});
document.querySelector("#heart-toggle").addEventListener("click", async () => {
  drawer.classList.remove("hidden");
  document.querySelector("#drawer-title").textContent = "// HEART_CORE";
  const data = await fetch("/api/heart/status").then((response) => response.json());
  const { stats, heartbeat } = data;
  document.querySelector("#memory-health").innerHTML = [
    [stats.principles,"PRINCIPES"], [stats.objectives,"OBJECTIFS"], [stats.experiences,"EXPÉRIENCES"], [stats.proposals,"PROPOSITIONS"]
  ].map(([value,label]) => `<span><b>${value}</b>${label}</span>`).join("");
  document.querySelector("#context").textContent = [
    `IDENTITÉ — ${heartbeat.identity.name}`,
    "",
    heartbeat.identity.mission,
    "",
    "RELATION",
    heartbeat.identity.relationship,
    "",
    "PRINCIPES",
    ...heartbeat.principles.map((item) => `• ${item.statement}`),
    "",
    "OBJECTIFS",
    ...heartbeat.objectives.map((item) => `• ${item.statement}`)
  ].join("\n");
});
document.querySelector("#memory-close").addEventListener("click", () => drawer.classList.add("hidden"));
document.querySelector("#scroll-top").addEventListener("click", () => chat.scrollTo({ top:0, behavior:"smooth" }));
document.querySelector("#scroll-bottom").addEventListener("click", () => chat.scrollTo({ top:chat.scrollHeight, behavior:"smooth" }));

const canvas=document.querySelector("#matrix"),ctx=canvas.getContext("2d");let drops=[];
function resize(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);drops=Array(Math.ceil(innerWidth/20)).fill(0).map(()=>Math.random()*-40)}
function rain(){ctx.fillStyle="rgba(2,8,5,.09)";ctx.fillRect(0,0,innerWidth,innerHeight);ctx.fillStyle="#20d75b";ctx.font="13px monospace";drops.forEach((d,i)=>{ctx.fillText(String.fromCharCode(0x30A0+Math.random()*96),i*20,d*18);drops[i]=d*18>innerHeight&&Math.random()>.975?0:d+1});requestAnimationFrame(rain)}
addEventListener("resize",resize);resize();if(!matchMedia("(prefers-reduced-motion: reduce)").matches)rain();
