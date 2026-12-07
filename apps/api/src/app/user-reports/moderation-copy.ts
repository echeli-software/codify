import type { NotifyContent } from '../notifications/notification.service.js';

/**
 * Moderation inbox notices (spec §8). Like the other server notification
 * copy, picked by `User.locale` (pt-* → pt-BR, anything else → en-US).
 * Neutral by design: never names the reporter, never blames.
 * Inbox only: the callers send them with push and email off.
 */

const isPt = (locale: string | null | undefined) =>
  (locale ?? 'en-US').toLowerCase().startsWith('pt');

type Notice = Pick<NotifyContent, 'kind' | 'title' | 'body' | 'deepLink'> & {
  action: null;
};

/** To each reporter whose report closed (resolved or dismissed). */
export function reportClosedCopy(locale: string): Notice {
  const pt = isPt(locale);
  return {
    kind: 'SYSTEM',
    title: pt ? 'Sobre a sua denúncia' : 'About your report',
    body: pt
      ? 'Obrigado. Nossa equipe deu uma olhada.'
      : 'Thanks. Our team took a look.',
    deepLink: '/notifications',
    action: null,
  };
}

/** To the owner when staff clear a pet's nickname. */
export function petNameResetCopy(locale: string): Notice {
  const pt = isPt(locale);
  return {
    kind: 'SYSTEM',
    title: pt ? 'Um recado da equipe Codify' : 'A note from the Codify team',
    body: pt
      ? 'O nome do seu pet foi redefinido. Você pode escolher um novo quando quiser.'
      : "Your pet's name was reset. You can choose a new one anytime.",
    deepLink: '/pets',
    action: null,
  };
}

/** To the user when staff reset their display name. */
export function displayNameResetCopy(locale: string): Notice {
  const pt = isPt(locale);
  return {
    kind: 'SYSTEM',
    title: pt ? 'Um recado da equipe Codify' : 'A note from the Codify team',
    body: pt
      ? 'Seu nome de exibição foi redefinido. Você pode escolher um novo no seu perfil.'
      : 'Your display name was reset. You can choose a new one in your profile.',
    deepLink: '/profile',
    action: null,
  };
}

/** Inbox only: no push, no email. */
export const INBOX_ONLY = { channels: { push: false, email: false } } as const;
