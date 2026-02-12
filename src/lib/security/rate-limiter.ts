interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS = 10;
const MAX_CONCURRENT = 3;

const ipCounts = new Map<string, RateLimitEntry>();
let concurrentCount = 0;

function cleanup(): void {
  const now = Date.now();
  for (const [key, entry] of ipCounts) {
    if (now > entry.resetAt) {
      ipCounts.delete(key);
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  error?: string;
  retryAfterMs?: number;
}

export function checkRateLimit(ip: string): RateLimitResult {
  cleanup();
  const now = Date.now();

  if (concurrentCount >= MAX_CONCURRENT) {
    return {
      allowed: false,
      error: 'Too many concurrent analyses. Please try again shortly.',
      retryAfterMs: 5000,
    };
  }

  const entry = ipCounts.get(ip);

  if (!entry || now > entry.resetAt) {
    ipCounts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= MAX_REQUESTS) {
    return {
      allowed: false,
      error: 'Rate limit exceeded. Please wait before making more requests.',
      retryAfterMs: entry.resetAt - now,
    };
  }

  entry.count++;
  return { allowed: true };
}

export function acquireConcurrency(): boolean {
  if (concurrentCount >= MAX_CONCURRENT) return false;
  concurrentCount++;
  return true;
}

export function releaseConcurrency(): void {
  if (concurrentCount > 0) concurrentCount--;
}

// For testing
export function resetRateLimiter(): void {
  ipCounts.clear();
  concurrentCount = 0;
}
