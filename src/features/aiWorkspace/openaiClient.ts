export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenAICompatibleConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';
export const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';

export function normalizeOpenAIBaseUrl(baseUrl: string): string {
  const trimmed = (baseUrl || '').trim().replace(/\/+$/, '');
  return trimmed || DEFAULT_OPENAI_BASE_URL;
}

export function buildChatCompletionsUrl(baseUrl: string): string {
  const normalized = normalizeOpenAIBaseUrl(baseUrl);
  if (normalized.endsWith('/chat/completions')) {
    return normalized;
  }
  return `${normalized}/chat/completions`;
}

export class AiClientError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'AiClientError';
    this.status = status;
  }
}

export async function createChatCompletion(
  config: OpenAICompatibleConfig,
  messages: ChatMessage[],
  options?: { fetchImpl?: typeof fetch },
): Promise<string> {
  const apiKey = (config.apiKey || '').trim();
  if (!apiKey) {
    throw new AiClientError(
      'Add an API key in Settings → AI (or in this panel). The key is stored only on this machine.',
    );
  }

  const model = (config.model || '').trim() || DEFAULT_OPENAI_MODEL;
  const url = buildChatCompletionsUrl(config.baseUrl);
  const fetchImpl = options?.fetchImpl ?? fetch;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.4,
      }),
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new AiClientError(
      `Could not reach the AI endpoint (${url}). ${detail}`,
    );
  }

  const raw = await response.text();
  if (!response.ok) {
    throw new AiClientError(
      `AI request failed (${response.status}): ${raw.slice(0, 400)}`,
      response.status,
    );
  }

  let data: any;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new AiClientError('The AI endpoint returned non-JSON text.');
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new AiClientError('The AI endpoint returned no text.');
  }

  return content.trim();
}
