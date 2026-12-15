# playwright-mcp-slim

**A drop-in stdio MCP proxy that puts `@playwright/mcp` accessibility snapshots on a strict diet — and stops your coding agent from curling `169.254.169.254`.**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](./LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](./package.json)
[![Zero Runtime Deps](https://img.shields.io/badge/runtime%20deps-0-success.svg)](./package.json)

---

## The Problem

Hook an AI coding agent up to `@playwright/mcp` on a real web app and two things happen almost immediately:

1. **Context-window arson.** Every page snapshot dumps thousands of tokens of nested `generic`, `none`, and `presentation` wrappers plus 150 identical `listitem` rows. Three clicks into a checkout flow and your agent has burned half its context window on empty `<div>` scaffolding.
2. **Accidental SSRF.** Give an autonomous browser tool unrestricted navigation and sooner or later a prompt injection (or a creative hallucination) points it at `localhost`, an RFC1918 intranet host, or the cloud metadata service at `169.254.169.254`.

`playwright-mcp-slim` sits transparently in front of `@playwright/mcp` over stdio JSON-RPC. It deterministically prunes accessibility tree bloat while keeping every interactive `[ref=eN]` handle intact, blocks private-network navigation before it hits the browser, and auto-restarts the upstream server on transient disconnects.

---

## Measured Benchmarks (`npm run bench`)

Measured against `benchmarks/run_bench.ts` (`--root-selector main --max-depth 4`, list deduplication enabled):

| Scenario | Raw Tokens (est.) | Pruned Tokens (est.) | Tokens Saved | Preserved Refs |
| :--- | ---: | ---: | ---: | ---: |
| Small Page (15 list items) | 325 | 78 | **76.0%** | 3 |
| Medium Page (50 list items) | 859 | 78 | **90.9%** | 3 |
| Large Page (150 list items) | 2,396 | 79 | **96.7%** | 3 |

Interactive controls (`heading`, `textbox`, `button`, etc.) retain their exact `[ref=eN]` handles so downstream clicks and form fills keep working without modification.

---

## 60-Second Quickstart

### Run as a Drop-In MCP Server

Replace your `@playwright/mcp` command in Claude Desktop, Cursor, or any MCP client config:

```bash
npx -y playwright-mcp-slim \
  --block-private-network \
  --max-depth 5 \
  --root-selector main \
  --allowed-origins "playwright.dev;example.com"
```

Forward extra flags straight to the upstream `@playwright/mcp` process after `--`:

```bash
npx -y playwright-mcp-slim --block-private-network -- --headless
```

### Try the 5-Second Local Demo

No browser launch required — see snapshot pruning and SSRF blocking in action right in your terminal:

```bash
npx -y playwright-mcp-slim demo
```

Or from a local clone:

```bash
npm install
npm run demo
npm run bench
npm test
```

---

## How It Works

```mermaid
flowchart LR
    A["AI Agent (MCP Client)"] -- "JSON-RPC (stdin)" --> B["playwright-mcp-slim"]
    B --> C{"networkGuard"}
    C -- "Blocked (SSRF / Disallowed)" --> D["MCP isError Response"]
    C -- "Allowed" --> E["Upstream @playwright/mcp"]
    E -- "Raw Snapshot" --> F["snapshotPruner"]
    F -- "Pruned Snapshot" --> A
```

- **Deterministic Snapshot Pruning (`snapshotPruner`):** Strips redundant `generic`, `none`, and `presentation` layout wrappers, scopes output to `--root-selector`, enforces `--max-depth`, and collapses repetitive sibling list items (disable with `--no-dedupe-lists`) while preserving interactive `[ref=eN]` handles.
- **SSRF & Private-Network Guard (`--block-private-network`):** Denies navigation to `localhost`, `127.0.0.0/8`, `::1`, RFC1918 private subnets, and cloud metadata (`169.254.169.254`). Pair with `--allowed-origins` for a strict semicolon-separated allowlist.
- **Auto-Restarting Stdio Proxy (`mcpProxy`):** Streams newline-delimited JSON-RPC traffic and transparently restarts the upstream server (configurable via `--upstream <cmd>`) on transient CDP or process disconnects.
- **Programmatic TypeScript API:** Import `pruneSnapshot`, `estimateTokens`, `checkUrlAllowed`, `isPrivateNetworkUrl`, or `createMcpProxy` directly from `playwright-mcp-slim`.

### CLI Options

| Flag | Description |
| :--- | :--- |
| `--max-depth <n>` | Maximum accessibility tree depth to emit |
| `--root-selector <text>` | Scope snapshot to the subtree matching a role or text |
| `--no-dedupe-lists` | Disable collapsing repetitive sibling list items |
| `--block-private-network` | Block loopback, RFC1918, and `169.254.169.254` |
| `--allowed-origins <list>` | Semicolon-separated allowlist of origins/hosts |
| `--upstream <cmd>` | Override upstream command (default: `npx -y @playwright/mcp`) |
| `demo` | Run the offline 5-second pruning & SSRF demo |

---

## Documentation & Governance

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Proxy data flow and module boundaries
- [SECURITY.md](./SECURITY.md) — SSRF posture, zero-egress design, and disclosure policy
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Development setup and pull request guidelines
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) — Community standards
- [LICENSE](./LICENSE) — Apache License 2.0
