import { EventEmitter } from "node:events";
import { spawn } from "node:child_process";
import readline from "node:readline";

export class CodexClient extends EventEmitter {
  #process;
  #nextId = 1;
  #pending = new Map();
  #ready;

  constructor() {
    super();
    this.#process = spawn("codex", ["app-server", "--stdio"], {
      stdio: ["pipe", "pipe", "pipe"]
    });
    readline.createInterface({ input: this.#process.stdout }).on("line", (line) => this.#receive(line));
    readline.createInterface({ input: this.#process.stderr }).on("line", (line) => this.emit("log", line));
    this.#process.once("exit", (code) => this.emit("exit", code));
    this.#process.once("error", (error) => this.emit("error", error));
    this.#ready = this.#initialize();
  }

  async #initialize() {
    await this.request("initialize", {
      clientInfo: { name: "orion", title: "ORION", version: "0.2.0" },
      capabilities: { experimentalApi: true, requestAttestation: false }
    });
    this.notify("initialized");
  }

  #send(message) {
    this.#process.stdin.write(`${JSON.stringify(message)}\n`);
  }

  #receive(line) {
    let message;
    try { message = JSON.parse(line); }
    catch { return this.emit("log", line); }

    if (message.id !== undefined && (message.result !== undefined || message.error)) {
      const pending = this.#pending.get(message.id);
      if (!pending) return;
      this.#pending.delete(message.id);
      if (message.error) pending.reject(new Error(message.error.message || "Erreur Codex"));
      else pending.resolve(message.result);
      return;
    }
    if (message.id !== undefined && message.method) this.emit("request", message);
    else if (message.method) this.emit("notification", message);
  }

  request(method, params = {}) {
    const id = this.#nextId++;
    const promise = new Promise((resolve, reject) => this.#pending.set(id, { resolve, reject }));
    this.#send({ method, id, params });
    return promise;
  }

  notify(method, params) {
    const message = { method };
    if (params !== undefined) message.params = params;
    this.#send(message);
  }

  respond(id, result) { this.#send({ id, result }); }
  async ready() { await this.#ready; }
  close() { this.#process.kill(); }
}
