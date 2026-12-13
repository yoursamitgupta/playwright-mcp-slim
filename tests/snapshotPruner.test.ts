import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pruneSnapshot } from '../src/filter/snapshotPruner.js';

const NOISY_SNAPSHOT = `- generic
  - generic
    - banner
      - link "Home" [ref=e1]
      - link "Docs" [ref=e2]
    - main
      - generic
        - heading "Orders" [level=1] [ref=e3]
        - list
          - listitem: Order #101
          - listitem: Order #102
          - listitem: Order #103
          - listitem: Order #104
          - listitem: Order #105
          - listitem: Order #106
        - generic
          - textbox "Search" [ref=e4]
          - button "Submit" [ref=e5]`;

describe('snapshotPruner', () => {
  it('prunes generic wrappers, scopes to rootSelector, and preserves interactive refs', () => {
    const res = pruneSnapshot(NOISY_SNAPSHOT, { rootSelector: 'main', dedupeLists: true, dedupeLimit: 2 });
    assert.ok(!res.snapshot.includes('banner'));
    assert.ok(res.snapshot.includes('[ref=e3]'));
    assert.ok(res.snapshot.includes('[ref=e4]'));
    assert.ok(res.snapshot.includes('[ref=e5]'));
    assert.ok(res.snapshot.includes('4 more similar items omitted'));
    assert.ok(res.reductionPercent > 40, `Expected >40% reduction, got ${res.reductionPercent}%`);
  });

  it('enforces maxDepth limit', () => {
    const res = pruneSnapshot(NOISY_SNAPSHOT, { maxDepth: 1 });
    assert.ok(!res.snapshot.includes('Order #101'));
  });
});
