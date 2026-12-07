import 'server-only';

/**
 * Server-side logging, and the only place `console` is allowed (oxlint bans it
 * everywhere else).
 *
 * §15 is the constraint: never log an email, a phone number or a booking reference. Log
 * the backend's `requestId` for correlation. So this takes a short event name and a bag
 * of **non-personal** fields, which keeps the decision at every call site explicit
 * rather than tempting someone to interpolate a guest's details into a string.
 */

type Fields = Readonly<Record<string, string | number | boolean | undefined>>;

function emit(level: 'warn' | 'error', event: string, fields: Fields): void {
  const parts = Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${String(value)}`);

  const line = [event, ...parts].join(' ');

  // oxlint-disable-next-line no-console -- the single sanctioned console call
  console[level](line);
}

export function logWarning(event: string, fields: Fields = {}): void {
  emit('warn', event, fields);
}

export function logError(event: string, fields: Fields = {}): void {
  emit('error', event, fields);
}
