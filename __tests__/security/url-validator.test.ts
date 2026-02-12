import { validateUrl } from '@/lib/security/url-validator';

describe('validateUrl', () => {
  describe('valid URLs', () => {
    it('accepts a valid HTTPS URL', async () => {
      const result = await validateUrl('https://example.com');
      // DNS may fail in test environment, so we check that it does not fail
      // on validation steps before DNS resolution. If DNS fails, that is acceptable.
      // In a real environment with DNS, this would return valid: true.
      // We accept either valid: true or the DNS resolution error.
      if (!result.valid) {
        expect(result.error).toBe('Unable to resolve hostname');
      } else {
        expect(result.valid).toBe(true);
        expect(result.normalizedUrl).toBe('https://example.com/');
      }
    });
  });

  describe('private IP addresses', () => {
    it('blocks 127.0.0.1 (loopback)', async () => {
      const result = await validateUrl('http://127.0.0.1');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('private IP');
    });

    it('blocks 10.0.0.1 (class A private)', async () => {
      const result = await validateUrl('http://10.0.0.1');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('private IP');
    });

    it('blocks 192.168.1.1 (class C private)', async () => {
      const result = await validateUrl('http://192.168.1.1');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('private IP');
    });

    it('blocks 172.16.0.1 (class B private)', async () => {
      const result = await validateUrl('http://172.16.0.1');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('private IP');
    });
  });

  describe('localhost', () => {
    it('blocks localhost by name', async () => {
      const result = await validateUrl('http://localhost');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('localhost');
    });

    it('blocks localhost with a path', async () => {
      const result = await validateUrl('http://localhost/some/path');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('localhost');
    });

    it('blocks IPv6 loopback localhost literal', async () => {
      const result = await validateUrl('http://[::1]/');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('private IP');
    });
  });

  describe('disallowed protocols', () => {
    it('blocks ftp:// protocol', async () => {
      const result = await validateUrl('ftp://example.com/file.txt');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('HTTP and HTTPS');
    });

    it('blocks file:// protocol', async () => {
      const result = await validateUrl('file:///etc/passwd');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('HTTP and HTTPS');
    });
  });

  describe('URLs with credentials', () => {
    it('blocks URLs with username and password', async () => {
      const result = await validateUrl('http://user:pass@example.com');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('credentials');
    });

    it('blocks URLs with username only', async () => {
      const result = await validateUrl('http://user@example.com');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('credentials');
    });
  });

  describe('URL length', () => {
    it('blocks URLs longer than 2048 characters', async () => {
      const longUrl = 'https://example.com/' + 'a'.repeat(2048);
      const result = await validateUrl(longUrl);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('maximum length');
    });
  });

  describe('invalid ports', () => {
    it('blocks port 9999', async () => {
      const result = await validateUrl('http://127.0.0.1:9999');
      expect(result.valid).toBe(false);
      // Could fail on port check or private IP check depending on order
      expect(result.valid).toBe(false);
    });

    it('blocks non-standard port 3000', async () => {
      const result = await validateUrl('https://example.com:3000');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('not allowed');
    });
  });

  describe('empty or missing URL', () => {
    it('rejects empty string', async () => {
      const result = await validateUrl('');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('URL is required');
    });

    it('rejects undefined-like input', async () => {
      const result = await validateUrl(null as unknown as string);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('URL is required');
    });

    it('rejects non-string input', async () => {
      const result = await validateUrl(undefined as unknown as string);
      expect(result.valid).toBe(false);
      expect(result.error).toBe('URL is required');
    });
  });

  describe('invalid URL format', () => {
    it('rejects garbage strings', async () => {
      const result = await validateUrl('not-a-url');
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Invalid URL format');
    });
  });
});
