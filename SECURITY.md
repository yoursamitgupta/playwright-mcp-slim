# Security Policy

## Zero-Egress & SSRF Isolation Posture

`playwright-mcp-slim` runs 100% locally as a stdio MCP proxy:

1. **Private Network & SSRF Guard (`--block-private-network`):** Inspects `browser_navigate` and `tabs` tool calls before forwarding to the upstream MCP server, blocking loopback (`localhost`, `127.0.0.0/8`, `::1`, `0.0.0.0`), RFC1918 private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local / cloud metadata (`169.254.0.0/16`, `fe80::/10`), and IPv6 ULA (`fc00::/7`).
2. **Origin Allowlist (`--allowed-origins`):** Enforces strict host/origin allowlisting before requests reach the browser.
3. **Zero Telemetry:** No analytics, crash reporting, or external network calls.

## Reporting a Vulnerability

Please report security issues privately via GitHub Security Advisories on `yoursamitgupta/playwright-mcp-slim`.
