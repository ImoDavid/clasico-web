import Link from 'next/link';

import { MailIcon, PhoneIcon } from '@/components/ui/icons';
import { HOTEL, verifiedSocials } from '@/lib/content/hotel';
import { CHECK_OUT } from '@/lib/domain/policy';

import { Wordmark } from './wordmark';

/**
 * The site footer.
 *
 * Both phone numbers are `tel:` links. On a phone — most of this traffic — a number that
 * cannot be tapped is a dead end, and the hotel's only cancellation route is a phone call
 * (§1), so these are load-bearing rather than decorative.
 *
 * Social links render only when `verified`. Management's requirements record says to keep
 * them pending until supplied and verified, and the two URLs on file disagree with the
 * tracker — so today this list is empty and `docs/content-pending.md` carries them. §19.21
 * makes publishing an unverified social URL a rejection.
 *
 * The closing line is the honest one §9 asks for: no rate on this site is a promise until
 * the booking is made.
 */

/**
 * Read once at module load rather than during render.
 *
 * Calling `new Date()` inside a component is impure: React may re-render, and on a
 * statically generated page it would also risk a server/client mismatch across a new
 * year. At module scope it is evaluated once — which for a static page means the year the
 * site was built, and that is the correct and conventional behaviour for a copyright line.
 */
const COPYRIGHT_YEAR = new Date().getFullYear();

const POLICY_LINKS = [
  { href: '/policies/booking-terms', label: 'Booking terms' },
  { href: '/policies/cancellation', label: 'Cancellation' },
  { href: '/policies/house-rules', label: 'House rules' },
  { href: '/policies/privacy', label: 'Privacy' },
] as const;

export function SiteFooter() {
  const socials = verifiedSocials();

  return (
    <footer className="mt-auto bg-surface-inverse text-text-on-inverse">
      <div className="mx-auto max-w-(--container-page) px-4 py-8 md:px-6 md:py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Wordmark onInverse />
            <p className="mt-4 max-w-sm text-sm text-text-muted-on-inverse">{HOTEL.tagline}</p>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.18em] text-text-accent-on-inverse uppercase">
              Find us
            </h2>
            <address className="mt-3 text-sm text-text-muted-on-inverse not-italic">
              {HOTEL.address.street}
              <br />
              {HOTEL.address.area}
              <br />
              {HOTEL.address.city}, {HOTEL.address.state}
            </address>

            <ul className="mt-4 flex flex-col gap-1">
              {HOTEL.phones.map((phone) => (
                <li key={phone.tel}>
                  <a
                    href={`tel:${phone.tel}`}
                    className="tap-target inline-flex items-center gap-2 text-sm font-medium text-text-on-inverse hover:text-text-accent-on-inverse"
                  >
                    <PhoneIcon />
                    {phone.display}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={`mailto:${HOTEL.email}`}
                  className="tap-target inline-flex items-center gap-2 text-sm font-medium break-all text-text-on-inverse hover:text-text-accent-on-inverse"
                >
                  <MailIcon />
                  {HOTEL.email}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.18em] text-text-accent-on-inverse uppercase">
              Good to know
            </h2>
            <ul className="mt-3 flex flex-col gap-1">
              {POLICY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="tap-target inline-flex items-center text-sm text-text-muted-on-inverse hover:text-text-on-inverse"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/booking"
                  className="tap-target inline-flex items-center text-sm text-text-muted-on-inverse hover:text-text-on-inverse"
                >
                  Find my booking
                </Link>
              </li>
            </ul>

            {socials.length > 0 && (
              <ul className="mt-4 flex gap-4">
                {socials.map((social) => (
                  <li key={social.href}>
                    <a
                      href={social.href}
                      rel="noreferrer noopener"
                      target="_blank"
                      className="text-sm text-text-muted-on-inverse hover:text-text-on-inverse"
                    >
                      {social.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-8 border-t border-border-inverse pt-6">
          <p className="text-xs text-text-muted-on-inverse">
            {CHECK_OUT.body} Rates and availability are confirmed at the time of booking.
          </p>
          <p className="mt-2 text-xs text-text-muted-on-inverse">
            © {COPYRIGHT_YEAR} {HOTEL.name}. {HOTEL.address.city}, {HOTEL.address.country}.
          </p>
        </div>
      </div>
    </footer>
  );
}
