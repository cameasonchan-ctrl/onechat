import {
  AiClientError,
  buildChatCompletionsUrl,
  createChatCompletion,
  normalizeOpenAIBaseUrl,
} from '../../../src/features/aiWorkspace/openaiClient';

describe('openaiClient', () => {
  describe('normalizeOpenAIBaseUrl', () => {
    it('defaults an empty value', () => {
      expect(normalizeOpenAIBaseUrl('')).toBe('https://api.openai.com/v1');
    });

    it('strips trailing slashes', () => {
      expect(normalizeOpenAIBaseUrl('https://example.com/v1///')).toBe(
        'https://example.com/v1',
      );
    });
  });

  describe('buildChatCompletionsUrl', () => {
    it('appends /chat/completions', () => {
      expect(buildChatCompletionsUrl('https://api.openai.com/v1')).toBe(
        'https://api.openai.com/v1/chat/completions',
      );
    });

    it('does not duplicate the path', () => {
      expect(
        buildChatCompletionsUrl(
          'https://api.openai.com/v1/chat/completions',
        ),
      ).toBe('https://api.openai.com/v1/chat/completions');
    });
  });

  describe('createChatCompletion', () => {
    it('refuses to call the network without an API key', async () => {
      const fetchImpl = jest.fn();
      await expect(
        createChatCompletion(
          { baseUrl: 'https://api.openai.com/v1', apiKey: '  ', model: 'gpt-4o-mini' },
          [{ role: 'user', content: 'hi' }],
          { fetchImpl: fetchImpl as any },
        ),
      ).rejects.toBeInstanceOf(AiClientError);
      expect(fetchImpl).not.toHaveBeenCalled();
    });

    it('returns the first choice content', async () => {
      const fetchImpl = jest.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            choices: [{ message: { content: '  Hello from the model  ' } }],
          }),
      });

      const result = await createChatCompletion(
        {
          baseUrl: 'https://api.openai.com/v1',
          apiKey: 'sk-test',
          model: 'gpt-4o-mini',
        },
        [{ role: 'user', content: 'hi' }],
        { fetchImpl: fetchImpl as any },
      );

      expect(result).toBe('Hello from the model');
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      const [url, init] = fetchImpl.mock.calls[0];
      expect(url).toBe('https://api.openai.com/v1/chat/completions');
      expect(init.headers.Authorization).toBe('Bearer sk-test');
    });

    it('surfaces HTTP errors without leaking the key', async () => {
      const fetchImpl = jest.fn().mockResolvedValue({
        ok: false,
        status: 401,
        text: async () => 'invalid api key',
      });

      await expect(
        createChatCompletion(
          {
            baseUrl: 'https://api.openai.com/v1',
            apiKey: 'sk-secret-value',
            model: 'gpt-4o-mini',
          },
          [{ role: 'user', content: 'hi' }],
          { fetchImpl: fetchImpl as any },
        ),
      ).rejects.toThrow(/401/);
    });
  });
});
