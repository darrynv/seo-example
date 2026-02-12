import { lookup } from 'dns/promises';
import { isIP } from 'net';

const MAX_URL_LENGTH = 2048;
const ALLOWED_PROTOCOLS = ['http:', 'https:'];
const ALLOWED_PORTS = [80, 443, 8080, 8443];

function normalizeHostname(hostname: string): string {
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    return hostname.slice(1, -1);
  }
  return hostname;
}

function parseIPv4(ip: string): [number, number, number, number] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;

  const octets = parts.map(part => Number(part));
  if (octets.some(octet => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
    return null;
  }

  return octets as [number, number, number, number];
}

function isPrivateIPv4(ip: string): boolean {
  const octets = parseIPv4(ip);
  if (!octets) return false;

  const [a, b] = octets;
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 169 && b === 254) return true; // 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark

  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase().split('%')[0];

  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // unique local
  if (normalized.startsWith('fe80:')) return true; // link-local

  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice('::ffff:'.length);
    return isPrivateIPv4(mapped);
  }

  return false;
}

function isPrivateIp(ip: string): boolean {
  const ipVersion = isIP(ip);
  if (ipVersion === 4) {
    return isPrivateIPv4(ip);
  }
  if (ipVersion === 6) {
    return isPrivateIPv6(ip);
  }
  return false;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  normalizedUrl?: string;
}

export async function validateUrl(input: string): Promise<ValidationResult> {
  if (!input || typeof input !== 'string') {
    return { valid: false, error: 'URL is required' };
  }

  const trimmed = input.trim();

  if (trimmed.length > MAX_URL_LENGTH) {
    return { valid: false, error: `URL exceeds maximum length of ${MAX_URL_LENGTH} characters` };
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }

  if (!ALLOWED_PROTOCOLS.includes(url.protocol)) {
    return { valid: false, error: 'Only HTTP and HTTPS protocols are allowed' };
  }

  if (url.username || url.password) {
    return { valid: false, error: 'URLs with credentials are not allowed' };
  }

  const port = url.port ? parseInt(url.port, 10) : (url.protocol === 'https:' ? 443 : 80);
  if (!ALLOWED_PORTS.includes(port)) {
    return { valid: false, error: `Port ${port} is not allowed. Allowed ports: ${ALLOWED_PORTS.join(', ')}` };
  }

  const hostname = normalizeHostname(url.hostname);

  if (hostname.toLowerCase() === 'localhost') {
    return { valid: false, error: 'Access to localhost is not allowed' };
  }

  const hostnameIpVersion = isIP(hostname);
  if (hostnameIpVersion !== 0 && isPrivateIp(hostname)) {
    return { valid: false, error: 'Access to private IP addresses is not allowed' };
  }

  if (hostnameIpVersion !== 0) {
    return { valid: true, normalizedUrl: url.toString() };
  }

  try {
    const resolved = await lookup(hostname, { all: true, verbatim: true });
    if (resolved.length === 0) {
      return { valid: false, error: 'Unable to resolve hostname' };
    }

    // Reject domains that resolve to any private address.
    if (resolved.some(record => isPrivateIp(record.address))) {
      return { valid: false, error: 'URL resolves to a private IP address' };
    }
  } catch {
    return { valid: false, error: 'Unable to resolve hostname' };
  }

  return { valid: true, normalizedUrl: url.toString() };
}
