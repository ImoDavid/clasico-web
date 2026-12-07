/**
 * Money. **The only module in this repository that divides by 100** (build prompt §6.3).
 *
 * Every amount on the wire is an integer number of kobo: `25000000` is ₦250,000.00. A
 * naira figure produced anywhere else is a bug, and a float is never correct — a price
 * is counted in minor units and only ever *displayed* in major ones.
 *
 * `currency` travels with every amount the API returns and is always `'NGN'` today. It is
 * read from the payload rather than assumed, and the `₦` sign is never hard-coded (§7.1),
 * so nothing here breaks if the hotel ever quotes a second currency.
 */

/** Three-letter ISO-4217 codes only; `Intl.NumberFormat` throws on anything else. */
const CURRENCY_CODE = /^[A-Za-z]{3}$/;

/**
 * Formatter construction is expensive and this is called once per price on a page of
 * room cards. The formatters hold no state of their own, so caching cannot stale.
 */
const FORMATTERS = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string): Intl.NumberFormat | undefined {
  if (!CURRENCY_CODE.test(currency)) return undefined;

  const key = currency.toUpperCase();
  const cached = FORMATTERS.get(key);
  if (cached !== undefined) return cached;

  let formatter: Intl.NumberFormat;
  try {
    formatter = new Intl.NumberFormat('en-NG', { style: 'currency', currency: key });
  } catch {
    // A syntactically valid code that this runtime's ICU data does not know.
    return undefined;
  }

  FORMATTERS.set(key, formatter);
  return formatter;
}

/**
 * Kobo to a guest-facing string: `formatMoney(25_000_000, 'NGN')` → `"₦250,000.00"`.
 *
 * Degrades to `"NGN 250000.00"` rather than throwing when the currency code is unusable.
 * A price is the single most important number on the page; rendering it plainly beats
 * taking down the whole room card because a formatter could not be built.
 */
export function formatMoney(minorUnits: number, currency: string): string {
  const major = minorUnits / 100;
  const formatter = formatterFor(currency);

  if (formatter === undefined) {
    const code = currency.trim();
    const text = major.toFixed(2);
    return code === '' ? text : `${code} ${text}`;
  }

  return formatter.format(major);
}

/**
 * Major units to minor, from the digit groups rather than by multiplication.
 *
 * `Number('4.35') * 100` is `434.99999999999994`, so the obvious implementation loses a
 * kobo on ordinary input. Building the integer from the whole and fractional parts makes
 * `toKobo(fromKobo(k)) === k` hold exactly.
 *
 * `undefined` for anything that is not a plain amount — this parses guest or fixture
 * input, so a rejection has to be representable rather than thrown.
 */
export function toKobo(majorUnits: string): number | undefined {
  const cleaned = majorUnits.replace(/[\s,]/g, '');
  const match = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (match === null) return undefined;

  const [, whole = '', fraction] = match;
  return Number(whole) * 100 + Number((fraction ?? '').padEnd(2, '0'));
}

/**
 * Minor units to a plain major-unit string, with no currency sign and no grouping —
 * for a form field's value, never for display. `formatMoney` is for display.
 */
export function fromKobo(minorUnits: number): string {
  return (minorUnits / 100).toFixed(2);
}
