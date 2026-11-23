import * as net from 'net';

export function sanitizeClientIp(rawIp?: string | string[]): string | null {
  if (!rawIp) {
    return null;
  }

  const ipStr = Array.isArray(rawIp) ? rawIp[0] : rawIp;
  // If comma separated, take first ip (client ip before proxies)
  const firstCandidate = ipStr.split(',')[0].trim();

  // Strip IPv6 mapped IPv4 prefix if present (e.g. ::ffff:127.0.0.1)
  const normalized = firstCandidate.replace(/^::ffff:/, '');

  if (net.isIP(normalized)) {
    return normalized;
  }

  if (net.isIP(firstCandidate)) {
    return firstCandidate;
  }

  return null;
}

