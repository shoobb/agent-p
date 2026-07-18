# Agent P

Agent P is a local, supervised coding agent interface built on top of the Codex CLI and the ORION local-context layer. It gives a user a visible workspace for conversations, bounded missions, approvals, and a persistent activity feed without publishing the project's own memory or logs in the repository.

## Agent P + ORION: a distinct Build Week project

This repository is the **Agent P + ORION** submission. Agent P is the primary product: the supervised control room where a user starts, observes, pauses, and constrains coding-agent missions. ORION is included as the local context and memory component that Agent P uses to prepare Codex sessions and retain local state.

It is intentionally separate from the **ORION-only** submission at [shoobb/orion-memory](https://github.com/shoobb/orion-memory). That repository presents ORION as a local memory system. This repository presents the additional product value of Agent P: a visible, permission-aware interface for supervised agent work built with the ORION components it needs.

## The problem

Long-running coding tasks need more than a chat box: users need to see what an agent is doing, constrain its scope, pause it, and approve sensitive actions. Agent P turns a Codex session into a small, local control room for that workflow.

## How it works

Agent P starts a local web server on `127.0.0.1`, opens a browser page, and connects that page to the locally installed Codex CLI through its app-server interface. A mission records its objective, working directory, action budget, and allowed capabilities. The interface shows streamed activity and requests approval before sensitive operations.

Agent P stores its runtime state locally:

- `memory/` contains the user's private Markdown memory;
- `.orion/` contains generated context, activity, and agent state;
- neither directory is committed to Git.

## Key features

- Direct conversation with Codex through a local browser interface.
- Supervised missions with a working directory, action budget, pause, and resume.
- Visible activity feed, timestamps, approvals, and outcomes.
- Local folder picker limited to the current user's home directory.
- Markdown-based private memory, initialized from a safe example.
- No production npm dependencies.

## Architecture

```text
Browser UI (public-p/) ──HTTP/SSE──> local P server (src/p-ui-server.js)
                                          │
                                          ├──> Codex CLI app-server
                                          ├──> mission state (.orion/, local only)
                                          └──> private memory (memory/, local only)
```

The repository includes the ORION memory layer because Agent P uses it to assemble local context for Codex. Agent P adds the mission lifecycle, action budget, supervision controls, browser interface, and activity feed.

## Technologies

- Node.js 18+ and standard library APIs
- Browser HTML, CSS, and vanilla JavaScript
- Codex CLI and its local app-server protocol
- Node's built-in test runner

## Prerequisites

- Node.js 18 or newer
- A locally installed and authenticated Codex CLI that supports `app-server`
- A desktop browser

## Quick Start

```bash
git clone https://github.com/shoobb/agent-p.git
cd agent-p
npm test
npm run check
node bin/orion.js setup
node bin/orion.js p
```

`setup` copies `memory.example/` to a new local `memory/` directory. Do not commit the resulting `memory/` directory.

The last command opens Agent P in your browser. If it does not open automatically, use the `http://127.0.0.1:<port>` URL printed in the terminal.

## Example use

1. Start Agent P with `node bin/orion.js p`.
2. Select **ACTIVATE AGENT**.
3. Enter a small objective, for example: `Inspect this repository and run the test suite.`
4. Use **BROWSE** to choose the repository folder, keep the default action budget, and launch the mission.
5. Watch the activity feed. Approve or decline any sensitive action requested by Codex.

## Jury Demo

The simplest repeatable demo is read-only verification:

```bash
node bin/orion.js p
```

In the interface, create a mission with:

- **Objective:** `Inspect package.json and run the test suite. Report the result without changing files.`
- **Folder:** the cloned `agent-p` directory
- **Permissions:** leave local write unchecked; keep tests checked

Expected result: Agent P displays the mission, streams the local inspection and test activity, then records a completion entry. The demo does not require external services beyond the authenticated local Codex CLI.

## Testing

Run these commands from the repository root:

```bash
npm test
npm run check
```

The test suite covers mission state, action budgets, memory behavior, continuity, and the supporting local modules. `npm run check` verifies JavaScript syntax for the application modules.

## Current prototype limitations

- Agent P is a local prototype, not a hosted multi-user service.
- It requires a user-installed, authenticated Codex CLI; it does not bundle a model or API key.
- The folder picker intentionally stays within the current user's home directory.
- The UI is tested through module tests and syntax checks; it does not yet have automated browser end-to-end tests.
- The project currently publishes from a repository named `orion-memory`; rename or mirror it to an `agent-p` repository before the final Build Week submission if the repository name must match the project name.

## How Codex & GPT-5.6 were used

Codex was used during development to inspect the codebase, discuss architecture, implement features, run tests, and debug issues. At runtime, Agent P starts and communicates with the locally installed Codex CLI through its app-server interface; Codex is therefore part of the product's local execution flow.

GPT-5.6 was used through Codex during development for reasoning, architecture discussions, implementation assistance, testing, and debugging. Agent P does not call a GPT-5.6 API directly, does not include an OpenAI API key, and does not pin a model. The model used at runtime is selected by the user's Codex environment.

## Privacy and security

Before publishing a fork, inspect `git status` and never force-add private data. The `.gitignore` excludes runtime state, personal memory, environment files, logs, and common local artifacts. Agent P is designed to ask for approval before sensitive or external actions, but users remain responsible for reviewing approvals and protecting their local Codex credentials.

## License

MIT. See [LICENSE](LICENSE).
