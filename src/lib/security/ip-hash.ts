import 'server-only';

import crypto from 'node:crypto';

function getHashSecret(): string {
  return process.env.IP_HASH_SECRET || 'aky-archive-local-ip-hash-fallback-salt-not-for-secrets';
}

/** One-way HMAC-SHA256 hash of IP + user-agent salt — never stores raw IP addresses in DB. */
export function hashIpAddress(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const clean = ip.split(',')[0]?.trim() || ip.trim();
  if (!clean) return null;
  return crypto.createHmac('sha256', getHashSecret()).update(clean).digest('hex');
}

export function getClientIpFromHeaders(headers: Headers): string | null {
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return headers.get('x-real-ip') || headers.get('cf-connecting-ip') || null;
}
