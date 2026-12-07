import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

import sitemap from '@/app/sitemap';

import { FACILITIES, publicFacilities, unannouncedFacilities } from './facilities';

/**
 * Management's requirement is that the four planned facilities exist in the system and
 * **stay hidden from the public site** until they are ready to announce them. §19.13
 * makes one reaching the HTML, the sitemap or the structured data a rejection, and notes
 * that hidden with CSS is not hidden.
 *
 * So this suite asserts absence by name, not by flag — a test that only checked
 * `visibility === 'public'` would still pass if someone rendered `FACILITIES` directly.
 */
const UNANNOUNCED_NAMES = ['Swimming Pool', 'Pool Bar', 'Pent Bar', 'Bukka Clasico'] as const;

const PUBLIC_NAMES = [
  'Rooms',
  'Main Bar',
  'Indoor Bar',
  'Football Viewing Lounge',
  'Snooker Board',
  'Table Tennis',
] as const;

describe('the facility inventory', () => {
  it('holds all ten facilities management listed', () => {
    expect(FACILITIES).toHaveLength(10);
  });

  it('publishes exactly six', () => {
    expect(publicFacilities()).toHaveLength(6);
  });

  it('withholds exactly four', () => {
    expect(unannouncedFacilities()).toHaveLength(4);
  });

  it('withholds the four management named, and only those', () => {
    expect(
      unannouncedFacilities()
        .map((facility) => facility.name)
        .sort(),
    ).toEqual([...UNANNOUNCED_NAMES].sort());
  });

  it('publishes the six management approved', () => {
    expect(
      publicFacilities()
        .map((facility) => facility.name)
        .sort(),
    ).toEqual([...PUBLIC_NAMES].sort());
  });

  it('keeps the themed bar names management gave them', () => {
    const themed = publicFacilities().map((facility) => facility.themedName);

    // Including management's own spelling "Bernabeau" — a brand fact, not a typo to fix
    // on their behalf (§3).
    expect(themed).toContain('Santiago Bernabeau Bar');
    expect(themed).toContain('Nou Camp Bar');
  });

  it('gives every facility 24-hour opening, as management confirmed', () => {
    for (const facility of FACILITIES) {
      expect(facility.openingHours).toBe('24h');
    }
  });

  it('uses a visibility concept of its own, not the backend’s active/inactive', () => {
    // ADR 11: `inactive` means "withdrawn from use", not "not yet announced", and a
    // facility deactivated for one reason would be published for the other.
    for (const facility of FACILITIES) {
      expect(['public', 'unannounced']).toContain(facility.visibility);
      expect(facility).not.toHaveProperty('active');
      expect(facility).not.toHaveProperty('status');
    }
  });
});

describe('no unannounced facility reaches public output', () => {
  it('is absent from the published facility list', () => {
    const published = JSON.stringify(publicFacilities());

    for (const name of UNANNOUNCED_NAMES) {
      expect(published).not.toContain(name);
    }
  });

  it('is absent from every published description, not just the names', () => {
    // The swimming pool is the trap: §11.3 permits mentioning it as a future plan in the
    // About narrative, but it must never appear as a facility listing — so no published
    // facility's own copy may name it either.
    const published = publicFacilities()
      .map((facility) => `${facility.name} ${facility.themedName ?? ''} ${facility.description}`)
      .join(' ')
      .toLowerCase();

    for (const name of UNANNOUNCED_NAMES) {
      expect(published).not.toContain(name.toLowerCase());
    }
  });

  it('is absent from the sitemap', () => {
    const urls = sitemap()
      .map((entry) => entry.url)
      .join(' ')
      .toLowerCase();

    for (const facility of unannouncedFacilities()) {
      expect(urls).not.toContain(facility.slug);
    }
  });

  it('exposes no slug that could be guessed into a published page', () => {
    // There is no /facilities/[slug] route, so the slugs are not addressable. If one is
    // ever added, this is the test that should fail until the filter is applied there too.
    const publicSlugs = publicFacilities().map((facility) => facility.slug);

    for (const facility of unannouncedFacilities()) {
      expect(publicSlugs).not.toContain(facility.slug);
    }
  });

  it('is unreachable from any page or component, because none imports FACILITIES', () => {
    // `publicFacilities()` is deliberately the only export that returns facilities for
    // rendering — there is no `allFacilities()` to reach for by mistake, and the module's
    // own comment says a page wanting everything "has to import FACILITIES explicitly,
    // which is greppable". This is that grep, as a test.
    //
    // It is output-independent: it protects every page that will ever exist, including
    // ones nobody has written, rather than only the pages a render test happens to cover.
    const roots = [join(process.cwd(), 'src', 'app'), join(process.cwd(), 'src', 'components')];

    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) return walk(full);
        return ['.ts', '.tsx'].includes(extname(entry.name)) ? [full] : [];
      });

    const files = roots.flatMap(walk);
    expect(files.length).toBeGreaterThan(15);

    // Comments are stripped first. A docblock cannot import anything, and the pages most
    // careful about this rule are exactly the ones that explain it by name — /facilities
    // says in its own header that it never imports `FACILITIES`, which is the right thing
    // for it to say and precisely what an unstripped scan would flag.
    const code = (source: string) =>
      source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

    const offenders = files.filter((file) =>
      /\bFACILITIES\b/.test(code(readFileSync(file, 'utf8'))),
    );

    expect(
      offenders.map((file) => relative(process.cwd(), file)),
      'A page or component references FACILITIES. Use publicFacilities(): the four unannounced facilities must not reach the HTML, the sitemap or the structured data (§11.3, §19.13).',
    ).toEqual([]);
  });
});
