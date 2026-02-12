import {
  checkRateLimit,
  acquireConcurrency,
  releaseConcurrency,
  resetRateLimiter,
} from '@/lib/security/rate-limiter';

describe('rate-limiter', () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  describe('checkRateLimit', () => {
    it('allows the first request from an IP', () => {
      const result = checkRateLimit('1.2.3.4');
      expect(result.allowed).toBe(true);
    });

    it('allows up to 10 requests from the same IP', () => {
      const ip = '1.2.3.4';
      for (let i = 0; i < 10; i++) {
        const result = checkRateLimit(ip);
        expect(result.allowed).toBe(true);
      }
    });

    it('blocks the 11th request from the same IP', () => {
      const ip = '1.2.3.4';
      for (let i = 0; i < 10; i++) {
        checkRateLimit(ip);
      }

      const result = checkRateLimit(ip);
      expect(result.allowed).toBe(false);
      expect(result.error).toContain('Rate limit exceeded');
      expect(result.retryAfterMs).toBeGreaterThan(0);
    });

    it('tracks different IPs independently', () => {
      const ip1 = '1.1.1.1';
      const ip2 = '2.2.2.2';

      // Exhaust ip1 limit
      for (let i = 0; i < 10; i++) {
        checkRateLimit(ip1);
      }

      // ip1 should be blocked
      expect(checkRateLimit(ip1).allowed).toBe(false);

      // ip2 should still be allowed
      expect(checkRateLimit(ip2).allowed).toBe(true);
    });

    it('blocks requests when concurrent limit is reached', () => {
      // Fill up the concurrency slots
      expect(acquireConcurrency()).toBe(true);
      expect(acquireConcurrency()).toBe(true);
      expect(acquireConcurrency()).toBe(true);

      // Now checkRateLimit should fail due to concurrency
      const result = checkRateLimit('5.5.5.5');
      expect(result.allowed).toBe(false);
      expect(result.error).toContain('concurrent');
    });
  });

  describe('acquireConcurrency', () => {
    it('allows acquiring up to 3 concurrent slots', () => {
      expect(acquireConcurrency()).toBe(true);
      expect(acquireConcurrency()).toBe(true);
      expect(acquireConcurrency()).toBe(true);
    });

    it('rejects the 4th concurrent acquisition', () => {
      acquireConcurrency();
      acquireConcurrency();
      acquireConcurrency();

      expect(acquireConcurrency()).toBe(false);
    });
  });

  describe('releaseConcurrency', () => {
    it('frees a slot so the next acquire succeeds', () => {
      acquireConcurrency();
      acquireConcurrency();
      acquireConcurrency();
      expect(acquireConcurrency()).toBe(false);

      releaseConcurrency();

      expect(acquireConcurrency()).toBe(true);
    });

    it('does not go below zero when called without prior acquire', () => {
      releaseConcurrency();
      releaseConcurrency();

      // Should still allow 3 acquires, not more
      expect(acquireConcurrency()).toBe(true);
      expect(acquireConcurrency()).toBe(true);
      expect(acquireConcurrency()).toBe(true);
      expect(acquireConcurrency()).toBe(false);
    });
  });

  describe('resetRateLimiter', () => {
    it('clears all rate limit state', () => {
      const ip = '1.2.3.4';
      for (let i = 0; i < 10; i++) {
        checkRateLimit(ip);
      }
      acquireConcurrency();
      acquireConcurrency();
      acquireConcurrency();

      expect(checkRateLimit(ip).allowed).toBe(false);
      expect(acquireConcurrency()).toBe(false);

      resetRateLimiter();

      expect(checkRateLimit(ip).allowed).toBe(true);
      expect(acquireConcurrency()).toBe(true);
    });
  });
});
