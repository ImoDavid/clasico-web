import type { SVGProps } from 'react';

/**
 * The icons the shell needs, inline.
 *
 * No icon library yet, deliberately (§16.1): the shell uses five glyphs, and a package
 * installed for five glyphs is a dependency added ahead of the code that needs it.
 *
 * When one is needed it will be **Iconify**, decided by the project owner — the backend's
 * amenity icons are already Iconify names (`"mdi:wifi"`), so that keeps the site on one
 * icon system rather than two. Sub-phase 1.1 at the earliest, and via Iconify's offline
 * route: its default runtime fetches icon data from a public API at request time, which
 * this site's CSP forbids.
 *
 * Every icon is `aria-hidden` and `focusable="false"`: these sit beside text that already
 * carries the meaning, so announcing them would only repeat it. An icon used *without*
 * a label needs a real accessible name at the call site instead.
 */

type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'>;

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </Icon>
  );
}

/**
 * The cross that closes the navigation.
 *
 * Drawn on the same 24×24 grid and with the same stroke weight as `MenuIcon`, and both are
 * rendered into the same button — the hamburger and the cross are two states of one
 * control, not two controls — so the two glyphs have to occupy the same optical space or
 * the button appears to jump as it changes.
 */
export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Icon>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6.6 2.8a1.7 1.7 0 0 1 2.3.5l1.4 2.1a1.7 1.7 0 0 1-.2 2.1l-1 1a12 12 0 0 0 4.4 4.4l1-1a1.7 1.7 0 0 1 2.1-.2l2.1 1.4a1.7 1.7 0 0 1 .5 2.3l-.8 1.2a2.6 2.6 0 0 1-3 1.1C11.3 17.4 6.6 12.7 4.3 6.6a2.6 2.6 0 0 1 1.1-3Z" />
    </Icon>
  );
}

export function MailIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
      <path d="m3 6 9 6.5L21 6" />
    </Icon>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </Icon>
  );
}
