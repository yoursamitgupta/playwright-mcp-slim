# Cutting Playwright MCP Snapshot Tokens by 70% & Blocking SSRF in One Proxy

Browser-use AI agents powered by Playwright MCP are fast—until a real-world SaaS dashboard returns a 12,000-token accessibility tree full of nested `generic` wrappers and 200-row tables, or an untrusted page tricks the agent into hitting `http://169.254.169.254/latest/meta-data/`.

## Meet `playwright-mcp-slim`

`playwright-mcp-slim` is an Apache-2.0 stdio MCP proxy (`npx -y playwright-mcp-slim`) that sits cleanly in front of `@playwright/mcp`:

1. **Snapshot Pruner (`--max-depth`, `--root-selector`, `--dedupe-lists`):** Strips layout-only `generic`/`none`/`presentation` nodes, scopes to the active region, and collapses repetitive list items—preserving every interactive `[ref=eN]` while slashing token usage by ~60–75%.
2. **SSRF Network Guard (`--block-private-network`, `--allowed-origins`):** Blocks loopback, RFC1918 subnets, and cloud metadata endpoints before `browser_navigate` ever reaches the browser.

Run the 5-second local demo:

```bash
npx -y playwright-mcp-slim demo
```
