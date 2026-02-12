import type { NextRequest } from 'next/server';
import { isIP } from 'net';

function isValidIp(value: string): boolean {
  return isIP(value) !== 0;
}

function parseForwardedFor(headerValue: string | null): string | null {
  if (!headerValue) return null;

  for (const entry of headerValue.split(',')) {
    const candidate = entry.trim();
    if (isValidIp(candidate)) {
      return candidate;
    }
  }

  return null;
}

export function getClientIp(request: NextRequest): string {
  const directIp = (request as NextRequest & { ip?: string }).ip;
  if (directIp && isValidIp(directIp)) {
    return directIp;
  }

  // Only trust proxy headers when explicitly enabled.
  if (process.env.TRUST_PROXY === 'true') {
    const forwardedIp = parseForwardedFor(request.headers.get('x-forwarded-for'));
    if (forwardedIp) {
      return forwardedIp;
    }

    const realIp = request.headers.get('x-real-ip')?.trim();
    if (realIp && isValidIp(realIp)) {
      return realIp;
    }
  }

  return '127.0.0.1';
}
