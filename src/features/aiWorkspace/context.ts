import type { ChatMessage } from './openaiClient';

export interface ServiceSnapshot {
  name: string;
  recipeId?: string;
  isEnabled: boolean;
  isMuted: boolean;
  unreadDirect: number;
  unreadIndirect: number;
}

export function snapshotServices(services: any[]): ServiceSnapshot[] {
  if (!Array.isArray(services)) {
    return [];
  }

  return services.map(service => {
    const recipeName = service?.recipe?.name;
    const recipeId = service?.recipe?.id;
    const name =
      (typeof service?.name === 'string' && service.name.trim()) ||
      (typeof recipeName === 'string' && recipeName.trim()) ||
      (typeof recipeId === 'string' && recipeId) ||
      'Untitled service';

    return {
      name,
      recipeId: typeof recipeId === 'string' ? recipeId : undefined,
      isEnabled: Boolean(service?.isEnabled),
      isMuted: Boolean(service?.isMuted),
      unreadDirect: Number(service?.unreadDirectMessageCount) || 0,
      unreadIndirect: Number(service?.unreadIndirectMessageCount) || 0,
    };
  });
}

export function summarizeServices(services: ServiceSnapshot[]): string {
  if (services.length === 0) {
    return 'No services are configured in this OneChat window yet.';
  }

  const lines = services.map(service => {
    const flags = [
      service.isEnabled ? 'enabled' : 'disabled',
      service.isMuted ? 'muted' : null,
    ].filter(Boolean);
    const recipe = service.recipeId ? ` [${service.recipeId}]` : '';
    return `- ${service.name}${recipe}: ${service.unreadDirect} direct unread, ${service.unreadIndirect} indirect unread (${flags.join(', ')})`;
  });

  const enabled = services.filter(service => service.isEnabled);
  const totalDirect = enabled.reduce(
    (sum, service) => sum + service.unreadDirect,
    0,
  );
  const totalIndirect = enabled.reduce(
    (sum, service) => sum + service.unreadIndirect,
    0,
  );

  return [
    `Configured services: ${services.length} (${enabled.length} enabled).`,
    `Unread across enabled services: ${totalDirect} direct, ${totalIndirect} indirect.`,
    '',
    'Per-service counts (from the desktop app, not from message bodies):',
    ...lines,
  ].join('\n');
}

const HONEST_LIMITS = [
  'OneChat cannot read the contents of service webviews (WhatsApp, Slack, etc.).',
  'Unread counts and service names come from the desktop app.',
  'Any message text must be pasted or typed by the user.',
].join(' ');

export function buildCatchUpMessages(args: {
  services: ServiceSnapshot[];
  pastedContext: string;
}): ChatMessage[] {
  const pasted = (args.pastedContext || '').trim();
  const serviceSummary = summarizeServices(args.services);

  const userParts = [
    'Catch me up across my messaging workspace.',
    '',
    serviceSummary,
    '',
  ];

  if (pasted) {
    userParts.push(
      'Message text I pasted or selected (treat as the only source of actual conversation content):',
      pasted,
    );
  } else {
    userParts.push(
      'I did not paste any message text. Summarize only from service names and unread counts. Say clearly that you cannot see the actual messages.',
    );
  }

  userParts.push(
    '',
    'Write a short briefing: what needs attention, what can wait, and any suggested next actions. Do not invent message contents.',
  );

  return [
    {
      role: 'system',
      content: `You are the OneChat workspace assistant. ${HONEST_LIMITS} Be concise and practical. Never claim you scraped a chat app.`,
    },
    {
      role: 'user',
      content: userParts.join('\n'),
    },
  ];
}

export function buildDraftReplyMessages(args: {
  services: ServiceSnapshot[];
  pastedContext: string;
  instruction?: string;
}): ChatMessage[] {
  const pasted = (args.pastedContext || '').trim();
  const instruction = (args.instruction || '').trim();
  const serviceSummary = summarizeServices(args.services);

  const userParts = [
    'Draft a reply I can paste back into a chat service.',
    '',
    serviceSummary,
    '',
  ];

  if (pasted) {
    userParts.push('Conversation / message I want to reply to:', pasted);
  } else {
    userParts.push(
      'I did not paste the conversation. Ask me for the message I want to reply to, and offer only a generic polite reply template.',
    );
  }

  if (instruction) {
    userParts.push('', `Tone / extra instruction: ${instruction}`);
  }

  userParts.push(
    '',
    'Return only the draft reply text, ready to paste. No preamble unless the context is missing.',
  );

  return [
    {
      role: 'system',
      content: `You are the OneChat workspace assistant helping draft replies. ${HONEST_LIMITS} Match the user's language. Do not invent facts from unread counts.`,
    },
    {
      role: 'user',
      content: userParts.join('\n'),
    },
  ];
}
