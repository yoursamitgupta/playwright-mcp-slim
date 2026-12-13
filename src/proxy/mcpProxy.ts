import { spawn, type ChildProcessByStdio } from 'node:child_process';
import readline from 'node:readline';
import type { Readable, Writable } from 'node:stream';
import { pruneSnapshot } from '../filter/snapshotPruner.js';
import { checkUrlAllowed } from '../security/networkGuard.js';
import type { ProxyOptions } from '../types.js';

interface JsonRpcMessage {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: {
    name?: string;
    arguments?: Record<string, unknown>;
  };
  result?: {
    content?: Array<{ type?: string; text?: string }>;
    isError?: boolean;
  };
}

export interface McpProxy {
  start(): void;
  stop(): void;
}

export function transformUpstreamMessage(rawLine: string, options: ProxyOptions): string {
  try {
    const msg = JSON.parse(rawLine) as JsonRpcMessage;
    if (msg.result?.content) {
      let modified = false;
      for (const item of msg.result.content) {
        if (item.type === 'text' && typeof item.text === 'string' && item.text.includes('[ref=e')) {
          item.text = pruneSnapshot(item.text, options).snapshot;
          modified = true;
        }
      }
      if (modified)
        return JSON.stringify(msg);
    }
  } catch {
    // Pass non-JSON lines through untouched.
  }
  return rawLine;
}

export function createMcpProxy(options: ProxyOptions = {}): McpProxy {
  const upstreamCmd = options.upstreamCommand ?? 'npx';
  const upstreamArgs = options.upstreamArgs ?? ['-y', '@playwright/mcp'];
  const maxRestarts = options.maxRestarts ?? 2;

  let child: ChildProcessByStdio<Writable, Readable, null> | null = null;
  let restarts = 0;
  let stopped = false;

  const spawnUpstream = () => {
    const spawned = spawn(upstreamCmd, upstreamArgs, { stdio: ['pipe', 'pipe', 'inherit'] });
    child = spawned;
    const rlOut = readline.createInterface({ input: spawned.stdout });
    rlOut.on('line', line => {
      process.stdout.write(transformUpstreamMessage(line, options) + '\n');
    });
    spawned.on('exit', () => {
      if (!stopped && restarts < maxRestarts) {
        restarts++;
        spawnUpstream();
      }
    });
  };

  return {
    start() {
      spawnUpstream();
      const rlIn = readline.createInterface({ input: process.stdin });
      rlIn.on('line', line => {
        try {
          const msg = JSON.parse(line) as JsonRpcMessage;
          if (msg.method === 'tools/call' && msg.params?.name === 'browser_navigate') {
            const url = msg.params.arguments?.url;
            if (typeof url === 'string') {
              const decision = checkUrlAllowed(url, options);
              if (!decision.allowed) {
                const blockedResponse = {
                  jsonrpc: '2.0',
                  id: msg.id ?? null,
                  result: {
                    isError: true,
                    content: [{ type: 'text', text: decision.reason ?? 'Blocked by playwright-mcp-slim' }],
                  },
                };
                process.stdout.write(JSON.stringify(blockedResponse) + '\n');
                return;
              }
            }
          }
        } catch {
          // Forward raw line if not JSON.
        }
        child?.stdin.write(line + '\n');
      });
    },
    stop() {
      stopped = true;
      child?.kill();
    },
  };
}
