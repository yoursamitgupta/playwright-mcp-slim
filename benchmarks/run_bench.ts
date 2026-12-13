import { pruneSnapshot } from '../src/filter/snapshotPruner.js';

function buildNoisySnapshot(listItems: number): string {
  const items = Array.from({ length: listItems }, (_, i) => `          - listitem: Catalog Item #${i + 1} - Wireless Peripheral`);
  return [
    '- generic',
    '  - generic',
    '    - banner',
    '      - generic',
    '        - navigation',
    '          - link "Home" [ref=e1]',
    '          - link "Docs" [ref=e2]',
    '          - link "Pricing" [ref=e3]',
    '    - main',
    '      - generic',
    '        - region',
    '          - heading "Product Catalog" [level=1] [ref=e4]',
    '          - list',
    ...items,
    '          - generic',
    '            - textbox "Search" [ref=e5]',
    '            - button "Checkout" [ref=e6]',
  ].join('\n');
}

const cases = [
  { name: 'Small Page (15 list items)', items: 15, rootSelector: 'main' },
  { name: 'Medium Page (50 list items)', items: 50, rootSelector: 'main' },
  { name: 'Large Page (150 list items)', items: 150, rootSelector: 'main' },
];

const rows = [
  '| Scenario | Raw Tokens (est.) | Pruned Tokens (est.) | Tokens Saved | Preserved Refs |',
  '|---|---:|---:|---:|---:|',
];

for (const c of cases) {
  const raw = buildNoisySnapshot(c.items);
  const res = pruneSnapshot(raw, { rootSelector: c.rootSelector, maxDepth: 4, dedupeLists: true, dedupeLimit: 3 });
  rows.push(`| ${c.name} | ${res.rawTokensEstimate} | ${res.prunedTokensEstimate} | ${res.reductionPercent}% | ${res.preservedRefs} |`);
}

// eslint-disable-next-line no-console
console.log(rows.join('\n'));
