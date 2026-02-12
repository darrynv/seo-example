import type { FetchResult } from '@/types';
import { validateUrl } from '@/lib/security/url-validator';

const MAX_RESPONSE_SIZE = 5 * 1024 * 1024; // 5MB
const TIMEOUT_MS = 10_000; // 10 seconds
const MAX_REDIRECTS = 5;

export async function fetchPage(url: string): Promise<FetchResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const startTime = Date.now();
  let currentUrl = url;
  let redirectCount = 0;

  try {
    while (true) {
      const response = await fetch(currentUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'IndexPilotBot/1.0 (SEO Intelligence)',
          'Accept': 'text/html,application/xhtml+xml',
        },
        redirect: 'manual',
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error(`Redirect response (${response.status}) missing Location header`);
        }

        if (redirectCount >= MAX_REDIRECTS) {
          throw new Error(`Too many redirects (max ${MAX_REDIRECTS})`);
        }

        const redirectUrl = new URL(location, currentUrl).toString();
        const redirectValidation = await validateUrl(redirectUrl);
        if (!redirectValidation.valid) {
          throw new Error(`Unsafe redirect target: ${redirectValidation.error}`);
        }

        currentUrl = redirectValidation.normalizedUrl!;
        redirectCount++;
        continue;
      }

      const responseTimeMs = Date.now() - startTime;

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
        throw new Error(`Expected HTML content, got: ${contentType}`);
      }

      const contentLength = response.headers.get('content-length');
      if (contentLength && parseInt(contentLength, 10) > MAX_RESPONSE_SIZE) {
        throw new Error(`Response too large: ${contentLength} bytes (max ${MAX_RESPONSE_SIZE})`);
      }

      const html = await response.text();
      if (html.length > MAX_RESPONSE_SIZE) {
        throw new Error(`Response body too large: ${html.length} bytes`);
      }

      const headers: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headers[key] = value;
      });

      return {
        html,
        url: currentUrl,
        statusCode: response.status,
        contentType,
        responseTimeMs,
        headers,
      };
    }
  } finally {
    clearTimeout(timeoutId);
  }
}
