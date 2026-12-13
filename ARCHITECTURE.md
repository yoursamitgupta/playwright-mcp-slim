# Architecture

`playwright-mcp-slim` sits in front of `@playwright/mcp` as a lightweight stdio JSON-RPC proxy, enforcing SSRF isolation on outbound requests and pruning accessibility snapshot responses before they hit the LLM context window.

```mermaid
flowchart LR
    A["AI Coding Agent (Claude / Cursor / Antigravity)"] -- "MCP JSON-RPC (stdin)" --> B["playwright-mcp-slim"]
    B --> C{"networkGuard (--block-private-network / --allowed-origins)"}
    C -- "Blocked (SSRF / Disallowed)" --> D["Return MCP isError Response"]
    C -- "Allowed" --> E["Upstream @playwright/mcp"]
    E -- "Raw Snapshot Response" --> F["snapshotPruner (--max-depth / --root-selector / dedupe)"]
    F -- "Pruned Snapshot (-60% to -75% tokens)" --> A
```

## Module Responsibilities

- `src/filter/snapshotPruner.ts`: Parses indentation-based ARIA accessibility trees, scopes to `--root-selector`, prunes redundant `generic` / `none` / `presentation` wrapper nodes while promoting their interactive children, enforces `--max-depth`, and collapses repetitive sibling list items.
- `src/security/networkGuard.ts`: Validates URLs against private-network IP/host ranges and `--allowed-origins` patterns.
- `src/proxy/mcpProxy.ts`: Streams newline-delimited JSON-RPC messages between client stdin/stdout and the upstream MCP child process, with automatic reconnect/restart on transient CDP/upstream disconnects.
- `src/cli.ts`: CLI argument parser and 5-second `playwright-mcp-slim demo` runner.
