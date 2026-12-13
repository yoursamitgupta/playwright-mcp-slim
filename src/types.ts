export interface PruneOptions {
  /** Maximum depth of the pruned accessibility tree (0-indexed from root). */
  maxDepth?: number;
  /** Keep only the subtree whose node text matches this substring/selector. */
  rootSelector?: string;
  /** Collapse repetitive sibling listitem/row nodes beyond dedupeLimit (default: true). */
  dedupeLists?: boolean;
  /** Max repetitive sibling listitem/row nodes to keep before summarizing (default: 3). */
  dedupeLimit?: number;
}

export interface PruneResult {
  snapshot: string;
  rawChars: number;
  prunedChars: number;
  rawTokensEstimate: number;
  prunedTokensEstimate: number;
  reductionPercent: number;
  preservedRefs: number;
}

export interface NetworkGuardOptions {
  blockPrivateNetwork?: boolean;
  allowedOrigins?: string[];
}

export interface NetworkGuardDecision {
  allowed: boolean;
  reason?: string;
}

export interface ProxyOptions extends PruneOptions, NetworkGuardOptions {
  upstreamCommand?: string;
  upstreamArgs?: string[];
  maxRestarts?: number;
}
