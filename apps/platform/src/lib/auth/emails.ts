// SEC-004, SEC-005: the five account emails, with the subjects approved in D-062.
import { createAdapters } from '@platform/adapters';
import { env } from '../../../env';
import type { Audience } from '../schemas/auth';

export const link = (audience: Audience, path: string): string =>
  new URL(path, audience === 'staff' ? env().HUB_URL : env().APP_URL).toString();

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const when = (date: Date) =>
  date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

async function send(to: string, subject: string, sentence: string, url?: string) {
  const anchor = url ? `<p><a href="${escape(url)}">${escape(url)}</a></p>` : '';
  await createAdapters().email.send({
    to,
    subject,
    html: `<p>${escape(sentence)}</p>${anchor}`,
    text: url ? `${sentence}\n${url}` : sentence,
  });
}

export const sendLockout = (to: string) =>
  send(
    to,
    'Your account is locked for 15 minutes',
    `Your account is locked for 15 minutes after too many wrong attempts at ${when(new Date())}.`,
  );

export const sendNewDevice = (to: string, userAgent: string) =>
  send(
    to,
    'New sign-in to your account',
    `New sign-in to your account at ${when(new Date())} from ${userAgent}.`,
  );

export const sendReset = (to: string, url: string) =>
  send(to, 'Reset your password', 'Use this link to reset your password.', url);

export const sendInvite = (to: string, url: string) =>
  send(to, 'You have been invited to atiujjwal', 'You have been invited to atiujjwal.', url);

export const sendEmailChange = (to: string, url: string) =>
  send(
    to,
    'Confirm your new email address',
    'Use this link to confirm your new email address.',
    url,
  );
