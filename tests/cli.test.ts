import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseCliArgs } from '../src/cli.js';
import { transformUpstreamMessage } from '../src/proxy/mcpProxy.js';

describe('cli & mcpProxy', () => {
  it('parses CLI flags cleanly', () => {
    const parsed = parseCliArgs([
      '--max-depth', '4',
      '--root-selector=main',
      '--block-private-network',
      '--allowed-origins', 'playwright.dev;example.com',
      '--',
      '--headless',
    ]);
    assert.equal(parsed.options.maxDepth, 4);
    assert.equal(parsed.options.rootSelector, 'main');
    assert.equal(parsed.options.blockPrivateNetwork, true);
    assert.deepEqual(parsed.options.allowedOrigins, ['playwright.dev', 'example.com']);
    assert.deepEqual(parsed.options.upstreamArgs, ['--headless']);
  });

  it('prunes upstream MCP JSON-RPC snapshot responses', () => {
    const msg = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      result: {
        content: [
          {
            type: 'text',
            text: '- generic\n  - generic\n    - main\n      - button "Pay" [ref=e1]',
          },
        ],
      },
    });
    const out = JSON.parse(transformUpstreamMessage(msg, { rootSelector: 'main' }));
    assert.equal(out.result.content[0].text, '- main\n  - button "Pay" [ref=e1]');
  });
});
