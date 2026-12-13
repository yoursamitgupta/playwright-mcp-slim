import type { NetworkGuardDecision, NetworkGuardOptions } from '../types.js';

export function isPrivateNetworkUrl(urlString: string): boolean {
  let hostname: string;
  try {
    hostname = new URL(urlString).hostname.replace(/^\[|\]$/g, '').toLowerCase();
  } catch {
    return false;
  }

  if (hostname === 'localhost' || hostname.endsWith('.localhost') || hostname === '::1' || hostname === '::' || hostname === '0.0.0.0')
    return true;

  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 127 || a === 10 || a === 0)
      return true;
    if (a === 172 && b >= 16 && b <= 31)
      return true;
    if (a === 192 && b === 168)
      return true;
    if (a === 169 && b === 254)
      return true;
  }

  if (/^(fe[89ab][0-9a-f]|f[cd][0-9a-f]{2}):/i.test(hostname) || hostname.startsWith('::ffff:'))
    return true;

  return false;
}

function matchesAllowedOrigin(urlString: string, pattern: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    return false;
  }
  const normalized = pattern.trim().toLowerCase();
  if (!normalized)
    return false;
  if (normalized.includes('://')) {
    const escaped = normalized.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp(`^${escaped}$`).test(parsed.origin.toLowerCase());
  }
  return parsed.hostname.toLowerCase() === normalized || parsed.host.toLowerCase() === normalized;
}

/**
 * Validate whether an agent-requested URL is permitted under --block-private-network and --allowed-origins.
 */
export function checkUrlAllowed(urlString: string, options: NetworkGuardOptions = {}): NetworkGuardDecision {
  if (options.blockPrivateNetwork && isPrivateNetworkUrl(urlString)) {
    return {
      allowed: false,
      reason: `Blocked private/loopback/metadata network request: ${urlString}`,
    };
  }

  if (options.allowedOrigins && options.allowedOrigins.length > 0) {
    const ok = options.allowedOrigins.some(origin => matchesAllowedOrigin(urlString, origin));
    if (!ok) {
      return {
        allowed: false,
        reason: `Origin not in --allowed-origins allowlist: ${urlString}`,
      };
    }
  }

  return { allowed: true };
}
