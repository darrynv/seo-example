import type { LlmConfig } from './config';

interface GeminiResponsePart {
  text?: string;
}

interface GeminiCandidate {
  content?: {
    parts?: GeminiResponsePart[];
  };
}

interface GeminiGenerateResponse {
  candidates?: GeminiCandidate[];
}

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  if (!trimmed.startsWith('```')) {
    return trimmed;
  }

  const firstNewline = trimmed.indexOf('\n');
  if (firstNewline === -1) {
    return trimmed;
  }

  const withoutOpening = trimmed.slice(firstNewline + 1);
  const closingIndex = withoutOpening.lastIndexOf('```');
  if (closingIndex === -1) {
    return withoutOpening.trim();
  }

  return withoutOpening.slice(0, closingIndex).trim();
}

function extractCandidateText(payload: GeminiGenerateResponse): string | null {
  const candidates = payload.candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return null;
  }

  const parts = candidates[0]?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) {
    return null;
  }

  for (const part of parts) {
    if (typeof part.text === 'string' && part.text.trim().length > 0) {
      return part.text;
    }
  }

  return null;
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || (status >= 500 && status <= 599);
}

function buildEndpoint(config: LlmConfig): string {
  const encodedModel = encodeURIComponent(config.model);
  const encodedKey = encodeURIComponent(config.apiKey || '');
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent?key=${encodedKey}`;
}

export async function generateGeminiJson(
  config: LlmConfig,
  prompt: string,
  systemInstruction: string
): Promise<unknown> {
  if (!config.enabled || !config.apiKey) {
    throw new Error('LLM is not enabled');
  }

  const endpoint = buildEndpoint(config);
  const body = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  };

  const attempts = 2;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        if (isRetryableStatus(response.status) && attempt < attempts) {
          continue;
        }
        throw new Error(`Gemini request failed with status ${response.status}`);
      }

      const payload = await response.json() as GeminiGenerateResponse;
      const candidateText = extractCandidateText(payload);
      if (!candidateText) {
        throw new Error('Gemini response did not include text output');
      }

      const cleaned = stripCodeFences(candidateText);
      return JSON.parse(cleaned) as unknown;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown Gemini request error');
      if (attempt === attempts) {
        throw lastError;
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError ?? new Error('Gemini request failed');
}
