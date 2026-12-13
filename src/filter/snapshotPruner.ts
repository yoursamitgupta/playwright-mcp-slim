import type { PruneOptions, PruneResult } from '../types.js';

interface TreeNode {
  raw: string;
  indent: number;
  children: TreeNode[];
}

const REDUNDANT_WRAPPER_RE = /^-\s+(?:generic|none|presentation|group|region)\b(?:\s+\[ref=e\d+\])?:?$/i;
const INTERACTIVE_RE = /\[ref=e\d+\]|^-\s+(?:button|link|textbox|checkbox|radio|combobox|menuitem|tab|heading|img|option)\b/i;
const LIST_ITEM_RE = /^-\s+(?:listitem|row|option)\b/i;

function parseTree(lines: string[]): TreeNode[] {
  const roots: TreeNode[] = [];
  const stack: TreeNode[] = [];

  for (const line of lines) {
    if (!line.trim())
      continue;
    const match = /^(\s*)(.*)$/.exec(line);
    if (!match)
      continue;
    const indent = match[1].length;
    const node: TreeNode = { raw: match[2], indent, children: [] };

    while (stack.length > 0 && stack[stack.length - 1].indent >= indent)
      stack.pop();

    if (stack.length === 0)
      roots.push(node);
    else
      stack[stack.length - 1].children.push(node);

    stack.push(node);
  }
  return roots;
}

function findRootSubtree(nodes: TreeNode[], rootSelector: string): TreeNode[] {
  const needle = rootSelector.toLowerCase();
  const matched: TreeNode[] = [];
  const visit = (list: TreeNode[]) => {
    for (const n of list) {
      if (n.raw.toLowerCase().includes(needle)) {
        matched.push(n);
        continue;
      }
      visit(n.children);
    }
  };
  visit(nodes);
  return matched;
}

function isRedundantWrapper(node: TreeNode): boolean {
  return REDUNDANT_WRAPPER_RE.test(node.raw.trim()) && !/:\s+\S/.test(node.raw);
}

function pruneNodes(
  nodes: TreeNode[],
  depth: number,
  options: Required<Pick<PruneOptions, 'dedupeLists' | 'dedupeLimit'>> & { maxDepth?: number },
): TreeNode[] {
  if (options.maxDepth !== undefined && depth > options.maxDepth)
    return [];

  const result: TreeNode[] = [];
  let consecutiveListCount = 0;
  let suppressedCount = 0;

  const flushSuppressed = () => {
    if (suppressedCount > 0) {
      result.push({ raw: `- ... (${suppressedCount} more similar items omitted)`, indent: depth * 2, children: [] });
      suppressedCount = 0;
    }
  };

  for (const node of nodes) {
    if (isRedundantWrapper(node)) {
      flushSuppressed();
      const promoted = pruneNodes(node.children, depth, options);
      result.push(...promoted);
      continue;
    }

    if (options.dedupeLists && LIST_ITEM_RE.test(node.raw)) {
      consecutiveListCount++;
      if (consecutiveListCount > options.dedupeLimit) {
        suppressedCount++;
        continue;
      }
    } else {
      flushSuppressed();
      consecutiveListCount = 0;
    }

    const nextChildren = pruneNodes(node.children, depth + 1, options);
    if (nextChildren.length === 0 && !INTERACTIVE_RE.test(node.raw) && !/:\s+\S/.test(node.raw))
      continue;

    result.push({ raw: node.raw, indent: depth * 2, children: nextChildren });
  }
  flushSuppressed();
  return result;
}

function serializeTree(nodes: TreeNode[], depth = 0): string[] {
  const lines: string[] = [];
  const pad = '  '.repeat(depth);
  for (const node of nodes) {
    lines.push(`${pad}${node.raw}`);
    if (node.children.length > 0)
      lines.push(...serializeTree(node.children, depth + 1));
  }
  return lines;
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Deterministically prune redundant layout/generic nodes, enforce maxDepth & rootSelector,
 * and deduplicate repetitive list items while preserving interactive element refs.
 */
export function pruneSnapshot(snapshot: string, options: PruneOptions = {}): PruneResult {
  const lines = snapshot.split(/\r?\n/);
  let roots = parseTree(lines);
  if (options.rootSelector)
    roots = findRootSubtree(roots, options.rootSelector);

  const prunedRoots = pruneNodes(roots, 0, {
    maxDepth: options.maxDepth,
    dedupeLists: options.dedupeLists ?? true,
    dedupeLimit: options.dedupeLimit ?? 3,
  });

  const pruned = serializeTree(prunedRoots).join('\n');
  const rawChars = snapshot.length;
  const prunedChars = pruned.length;
  const rawTokensEstimate = estimateTokens(snapshot);
  const prunedTokensEstimate = estimateTokens(pruned);
  const reductionPercent = rawTokensEstimate > 0
    ? Number((((rawTokensEstimate - prunedTokensEstimate) / rawTokensEstimate) * 100).toFixed(1))
    : 0;
  const preservedRefs = (pruned.match(/\[ref=e\d+\]/g) ?? []).length;

  return {
    snapshot: pruned,
    rawChars,
    prunedChars,
    rawTokensEstimate,
    prunedTokensEstimate,
    reductionPercent,
    preservedRefs,
  };
}
