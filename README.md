# playwright-mcp-slim

Drop-in CLI & stdio MCP proxy (`npx -y playwright-mcp-slim`) wrapping `@playwright/mcp` to prune accessibility snapshot token bloat (~60–75% saved) and block SSRF/private-network access.

## Features

- **Deterministic Snapshot Pruning:** Removes redundant `generic`/`none`/`presentation` layout wrappers, scopes to `--root-selector`, enforces `--max-depth`, and collapses repetitive sibling list items while preserving interactive `[ref=eN]` handles.
- **SSRF & Private-Network Guard (`--block-private-network`):** Blocks agent navigation to `localhost`, `127.0.0.0/8`, `::1`, RFC1918 subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and cloud metadata (`169.254.169.254`).
- **Auto-Restarting Stdio Proxy:** Transparently forwards MCP JSON-RPC traffic and restarts the upstream server on transient disconnects.

## Quickstart

```bash
npx -y playwright-mcp-slim \
  --block-private-network \
  --max-depth 5 \
  --root-selector main \
  --allowed-origins "playwright.dev;example.com"
```

## 5-Second Demo, Tests & Benchmarks

```bash
npm run demo
npm run bench
npm test
```
