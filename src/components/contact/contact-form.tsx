'use client';

import { useState } from 'react';

import { ArrowRightIcon, MailIcon } from '@/components/ui/icons';

/**
 * The enquiry form.
 *
 * ## Why it hands off instead of submitting
 *
 * This site has nowhere to deliver a message to. There is no public enquiry endpoint on
 * the hotel API (recorded in `docs/backend-contract-gaps.md`), no mail transport here,
 * and the content security policy sets `form-action 'self'`, so the form cannot post to a
 * third-party form service even if we wanted one — which we would not, because that is
 * somebody else's database holding a guest's name and telephone number.
 *
 * So the form composes the message and hands it to the guest's own email client,
 * addressed and filled in. **Nothing is stored, transmitted to us, or logged**: the
 * message never touches this server, which is also the honest answer to Nigeria's NDPA
 * while there is no consent mechanism and no privacy notice to point at. The day a real
 * enquiry endpoint exists, the handoff is replaced by a submit and the fields do not
 * change.
 *
 * ## Why it is a client component
 *
 * Building the handoff link needs the field values, and the alternatives were worse: a
 * GET form would put a guest's name, telephone number and message into the URL and
 * therefore into the host's request logs, and a server action would have to receive the
 * message on a server that has nowhere to put it.
 *
 * Without JavaScript the form cannot do its job, so it says so in a `<noscript>` and the
 * page carries the email address, both telephone numbers and the address above it in
 * plain HTML. Nobody is stranded; the form is the enhancement, not the route.
 *
 * ## What it does not collect
 *
 * No identity document or number, no date of birth, no postal address, no card details —
 * ADR 11 forbids all four outright, and none of them is any of this site's business.
 */

const REASONS = [
  'A booking enquiry',
  'Changing or cancelling a booking',
  'A group booking',
  'Something else',
] as const;

export function ContactForm({ email, hotelName }: { email: string; hotelName: string }) {
  const [sendHref, setSendHref] = useState<string | undefined>(undefined);

  function compose(form: HTMLFormElement) {
    const data = new FormData(form);
    // FormData yields `string | File | null`; every field here is a text control, so a
    // non-string is not a case to coerce — it is a case that cannot happen.
    const read = (key: string) => {
      const value = data.get(key);
      return typeof value === 'string' ? value.trim() : '';
    };

    const name = read('name');
    const reason = read('reason');
    const phone = read('phone');
    const message = read('message');

    const body = [
      message,
      '',
      '—',
      `From: ${name}`,
      phone === '' ? undefined : `Phone: ${phone}`,
      `Sent from the ${hotelName} website`,
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    return `mailto:${email}?subject=${encodeURIComponent(reason)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <form
      // The handoff is built here, so the browser must not navigate.
      onSubmit={(event) => {
        event.preventDefault();
        setSendHref(compose(event.currentTarget));
      }}
      aria-labelledby="contact-form-heading"
      className="rounded-lg border border-border bg-surface-raised p-5 md:p-6"
    >
      <h2 id="contact-form-heading" className="text-xl text-text">
        Send us a message
      </h2>
      <p className="mt-2 text-sm text-text-muted">
        Fill this in and we will open it in your email app, addressed and ready to send. Nothing is
        stored on this website.
      </p>

      <noscript>
        <p className="mt-4 rounded-md border border-border bg-surface-sunken p-3 text-sm text-text">
          This form needs JavaScript to prepare your message. Email us directly at{' '}
          <a href={`mailto:${email}`} className="font-medium text-text-accent underline">
            {email}
          </a>
          , or use one of the numbers above.
        </p>
      </noscript>

      <div className="mt-5 flex flex-col gap-4">
        <Field label="Your name" htmlFor="name">
          <input
            type="text"
            id="name"
            name="name"
            required
            autoComplete="name"
            className="tap-target w-full rounded-md border border-border bg-surface px-3 text-base text-text"
          />
        </Field>

        <Field
          label="Your phone number"
          htmlFor="phone"
          hint="Optional — if you would rather we rang you"
        >
          <input
            type="tel"
            id="phone"
            name="phone"
            autoComplete="tel"
            inputMode="tel"
            aria-describedby="phone-hint"
            className="tap-target w-full rounded-md border border-border bg-surface px-3 text-base text-text"
          />
        </Field>

        <Field label="What is it about?" htmlFor="reason">
          <select
            id="reason"
            name="reason"
            defaultValue={REASONS[0]}
            className="tap-target w-full rounded-md border border-border bg-surface px-3 text-base text-text"
          >
            {REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {reason}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Your message" htmlFor="message">
          <textarea
            id="message"
            name="message"
            required
            rows={6}
            maxLength={2000}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-base text-text"
          />
        </Field>
      </div>

      <div className="mt-5">
        <button
          type="submit"
          className="tap-target inline-flex items-center justify-center gap-2 rounded-md bg-surface-accent px-6 text-base font-semibold text-text-on-accent transition-opacity duration-150 hover:opacity-90"
        >
          Prepare my message
          <ArrowRightIcon />
        </button>
      </div>

      {/*
        Announced when it appears, because a sighted guest sees a new panel and a screen
        reader otherwise would not. It is the actual send step, so missing it is missing
        the point of the form.
      */}
      <div aria-live="polite">
        {sendHref !== undefined && (
          <div className="mt-6 rounded-md border border-border-accent bg-surface-sunken p-4">
            <p className="text-sm font-medium text-text">Your message is ready.</p>
            <p className="mt-1 text-sm text-text-muted">
              This opens your email app with everything filled in. Press send there and it comes
              straight to us.
            </p>
            <a
              href={sendHref}
              className="tap-target mt-4 inline-flex items-center gap-2 rounded-md bg-surface-inverse px-5 text-sm font-semibold text-text-on-inverse transition-colors duration-150 hover:bg-neutral-800"
            >
              <MailIcon />
              Open my email app
            </a>
          </div>
        )}
      </div>
    </form>
  );
}

/** A real `<label>` tied to its control, with the hint announced alongside it (§12.4). */
function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-text">
        {label}
      </label>
      {children}
      {hint !== undefined && (
        <span id={`${htmlFor}-hint`} className="text-xs text-text-muted">
          {hint}
        </span>
      )}
    </div>
  );
}
