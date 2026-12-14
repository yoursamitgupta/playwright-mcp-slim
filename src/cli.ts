#!/usr/bin/env node
import { pruneSnapshot } from './filter/snapshotPruner.js';
import { checkUrlAllowed } from './security/networkGuard.js';
import { createMcpProxy } from './proxy/mcpProxy.js';
import type { ProxyOptions } from './types.js';

const VERSION = '0.1.0';

const DEMO_RAW_SNAPSHOT = `- generic
  - generic
    - banner
      - generic
        - navigation
          - link "Home" [ref=e1]
          - link "Docs" [ref=e2]
          - link "Pricing" [ref=e3]
    - main
      - generic
        - region
          - heading "Checkout" [level=1] [ref=e4]
          - list
            - listitem: Item 1 - Mechanical Keyboard
            - listitem: Item 2 - USB-C Hub
            - listitem: Item 3 - Laptop Stand
            - listitem: Item 4 - Desk Mat
            - listitem: Item 5 - Webcam
            - listitem: Item 6 - Monitor Arm
            - listitem: Item 7 - Mouse Pad
            - listitem: Item 8 - Cable Tray
          - generic
            - generic
              - textbox "Email" [ref=e5]
              - button "Complete Order" [ref=e6]
    - contentinfo
      - generic
        - text: Copyright 2026`;

export function parseCliArgs(argv: string[]): { subcommand?: string; options: ProxyOptions; help?: boolean; version?: boolean } {
  const options: ProxyOptions = { dedupeLists: true };
  let subcommand: string | undefined;
  let help = false;
  let version = false;

  const rest = [...argv];
  if (rest[0] === 'demo')
    subcommand = rest.shift();

  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === '--') {
      options.upstreamArgs = [...(options.upstreamArgs ?? []), ...rest.slice(i + 1)];
      break;
    }
    if (arg === '-h' || arg === '--help') {
      help = true;
    } else if (arg === '-v' || arg === '--version') {
      version = true;
    } else if (arg === '--block-private-network') {
      options.blockPrivateNetwork = true;
    } else if (arg === '--no-dedupe-lists') {
      options.dedupeLists = false;
    } else if (arg === '--max-depth' && rest[i + 1]) {
      options.maxDepth = Number(rest[++i]);
    } else if (arg.startsWith('--max-depth=')) {
      options.maxDepth = Number(arg.split('=')[1]);
    } else if (arg === '--root-selector' && rest[i + 1]) {
      options.rootSelector = rest[++i];
    } else if (arg.startsWith('--root-selector=')) {
      options.rootSelector = arg.slice('--root-selector='.length);
    } else if (arg === '--allowed-origins' && rest[i + 1]) {
      options.allowedOrigins = rest[++i].split(';').map(s => s.trim()).filter(Boolean);
    } else if (arg.startsWith('--allowed-origins=')) {
      options.allowedOrigins = arg.slice('--allowed-origins='.length).split(';').map(s => s.trim()).filter(Boolean);
    } else if (arg === '--upstream' && rest[i + 1]) {
      const parts = rest[++i].split(/\s+/);
      options.upstreamCommand = parts[0];
      options.upstreamArgs = parts.slice(1);
    }
  }

  return { subcommand, options, help, version };
}

export function runDemo(): void {
  const pruned = pruneSnapshot(DEMO_RAW_SNAPSHOT, {
    rootSelector: 'main',
    maxDepth: 4,
    dedupeLists: true,
    dedupeLimit: 3,
  });

  const ssrfAttempt = checkUrlAllowed('http://169.254.169.254/latest/meta-data/', {
    blockPrivateNetwork: true,
  });
  const publicAttempt = checkUrlAllowed('https://playwright.dev/', {
    blockPrivateNetwork: true,
  });

  // eslint-disable-next-line no-console
  console.log('\n=== playwright-mcp-slim 5-Second Demo ===\n');
  // eslint-disable-next-line no-console
  console.table([
    {
      mode: 'Raw Snapshot',
      chars: pruned.rawChars,
      estTokens: pruned.rawTokensEstimate,
      saved: '0%',
      preservedRefs: (DEMO_RAW_SNAPSHOT.match(/\[ref=e\d+\]/g) ?? []).length,
    },
    {
      mode: 'Pruned Snapshot',
      chars: pruned.prunedChars,
      estTokens: pruned.prunedTokensEstimate,
      saved: `${pruned.reductionPercent}%`,
      preservedRefs: pruned.preservedRefs,
    },
  ]);

  // eslint-disable-next-line no-console
  console.log('Pruned Accessibility Tree:\n' + pruned.snapshot + '\n');
  // eslint-disable-next-line no-console
  console.log('SSRF Guard Checks:');
  // eslint-disable-next-line no-console
  console.log(`- http://169.254.169.254/latest/meta-data/ -> allowed=${ssrfAttempt.allowed} (${ssrfAttempt.reason})`);
  // eslint-disable-next-line no-console
  console.log(`- https://playwright.dev/                 -> allowed=${publicAttempt.allowed}\n`);
}

function printHelp(): void {
  // eslint-disable-next-line no-console
  console.log(`playwright-mcp-slim v${VERSION}

Usage:
  playwright-mcp-slim [options] [-- <upstream-args>]
  playwright-mcp-slim demo

Options:
  --max-depth <n>           Maximum accessibility tree depth
  --root-selector <text>    Scope snapshot to subtree matching text/role
  --no-dedupe-lists         Disable collapsing repetitive sibling list items
  --block-private-network   Block localhost, 127.0.0.1, ::1, RFC1918, 169.254.169.254
  --allowed-origins <list>  Semicolon-separated allowlist of origins/hosts
  --upstream <cmd>          Upstream MCP command (default: "npx -y @playwright/mcp")
  -h, --help                Show help
  -v, --version             Show version`);
}

const invokedBin = process.argv[1] ?? '';
if (invokedBin.endsWith('cli.js') || invokedBin.endsWith('playwright-mcp-slim')) {
  const { subcommand, options, help, version } = parseCliArgs(process.argv.slice(2));
  if (help) {
    printHelp();
    process.exit(0);
  }
  if (version) {
    // eslint-disable-next-line no-console
    console.log(VERSION);
    process.exit(0);
  }
  if (subcommand === 'demo') {
    runDemo();
    process.exit(0);
  }
  createMcpProxy(options).start();
}
