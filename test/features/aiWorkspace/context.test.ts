import {
  buildCatchUpMessages,
  buildDraftReplyMessages,
  snapshotServices,
  summarizeServices,
} from '../../../src/features/aiWorkspace/context';

describe('aiWorkspace context', () => {
  const services = snapshotServices([
    {
      name: 'Work Slack',
      recipe: { id: 'slack', name: 'Slack' },
      isEnabled: true,
      isMuted: false,
      unreadDirectMessageCount: 3,
      unreadIndirectMessageCount: 10,
    },
    {
      name: '',
      recipe: { id: 'whatsapp', name: 'WhatsApp' },
      isEnabled: true,
      isMuted: true,
      unreadDirectMessageCount: 1,
      unreadIndirectMessageCount: 0,
    },
  ]);

  it('uses the service name or falls back to the recipe', () => {
    expect(services[0].name).toBe('Work Slack');
    expect(services[1].name).toBe('WhatsApp');
    expect(services[1].unreadDirect).toBe(1);
  });

  it('summarizes unread counts without inventing message bodies', () => {
    const summary = summarizeServices(services);
    expect(summary).toContain('Work Slack');
    expect(summary).toContain('3 direct unread');
    expect(summary).not.toContain('hey can you review');
  });

  it('builds a catch-up prompt that admits webview limits', () => {
    const messages = buildCatchUpMessages({
      services,
      pastedContext: '',
    });
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toMatch(/cannot read/i);
    expect(messages[1].content).toMatch(/did not paste/i);
  });

  it('includes pasted text as the only conversation source', () => {
    const messages = buildCatchUpMessages({
      services,
      pastedContext: 'Alice: can you review the PR?',
    });
    expect(messages[1].content).toContain('Alice: can you review the PR?');
    expect(messages[1].content).toMatch(/only source of actual conversation/i);
  });

  it('asks for context when drafting without pasted text', () => {
    const messages = buildDraftReplyMessages({
      services,
      pastedContext: '',
    });
    expect(messages[1].content).toMatch(/did not paste the conversation/i);
  });

  it('returns a paste-ready draft prompt when context is present', () => {
    const messages = buildDraftReplyMessages({
      services,
      pastedContext: 'Thanks for waiting — can we meet tomorrow?',
      instruction: 'short and warm',
    });
    expect(messages[1].content).toContain('short and warm');
    expect(messages[1].content).toMatch(/Return only the draft reply/i);
  });
});
