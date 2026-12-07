import { execFileSync } from 'node:child_process';

import { describe, expect, it } from 'vitest';

import { MEDIA, allMedia, placeholderMedia } from './media';

/**
 * The placeholder gate (§11.2, §16.3).
 *
 * The registry invariants are cheap to assert. The gate itself is a build script, and the
 * only honest way to test a gate is to **run it and check it fails** — asserting on the
 * logic beside it would prove nothing about whether `npm run build` actually stops.
 */

/** A non-zero exit from `execFileSync` throws, carrying the streams on the error. */
type SpawnFailure = { status?: unknown; stdout?: unknown; stderr?: unknown };

const isSpawnFailure = (value: unknown): value is SpawnFailure =>
  typeof value === 'object' && value !== null;

const asText = (value: unknown): string => (typeof value === 'string' ? value : '');

function runGate(env: Record<string, string>): { status: number; output: string } {
  try {
    const output = execFileSync('node', ['scripts/check-placeholders.ts'], {
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ...process.env, ...env },
    });
    return { status: 0, output };
  } catch (error) {
    if (!isSpawnFailure(error)) return { status: 1, output: '' };

    return {
      status: typeof error.status === 'number' ? error.status : 1,
      output: `${asText(error.stdout)}${asText(error.stderr)}`,
    };
  }
}

describe('the media registry', () => {
  it('declares where every image renders, so a replacement can be checked in place', () => {
    for (const media of allMedia()) {
      expect(media.usedOn.length, `${media.id} needs a usedOn`).toBeGreaterThan(10);
    }
  });

  it('gives every placeholder a note saying what it is waiting for', () => {
    for (const media of placeholderMedia()) {
      expect(media.note, `${media.id} is a placeholder with no note`).toBeDefined();
    }
  });

  it('gives every image either meaningful alt text or an explicit empty string', () => {
    // §12.4: decorative images get alt="", content images get a description. What is
    // not acceptable is a missing one.
    for (const media of allMedia()) {
      expect(typeof media.alt).toBe('string');
    }
  });

  it('keys each entry by its own id, so the registry cannot drift from its keys', () => {
    for (const [key, media] of Object.entries(MEDIA)) {
      // `roomGeneric` ↔ `room-generic`
      const expected = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      expect(media.id).toBe(expected);
    }
  });

  it('still has placeholders, which is why the gate exists', () => {
    // When this fails, the hotel has real photography and that is good news. The gate
    // and these tests can then be retired deliberately rather than rotting.
    expect(placeholderMedia().length).toBeGreaterThan(0);
  });
});

describe('the production build gate', () => {
  it('fails a production build when placeholders would ship unflagged', () => {
    // This is the mechanism that stops a stand-in becoming the hotel's homepage for a
    // year. Verified by seeing it fail, not by reading it.
    const result = runGate({ NODE_ENV: 'production', ALLOW_PLACEHOLDER_MEDIA: 'false' });

    expect(result.status).toBe(1);
    expect(result.output).toContain('would ship in a production build');
    expect(result.output).toContain('docs/content-pending.md');
  });

  it('fails when the flag is absent entirely, not just when it is false', () => {
    const result = runGate({ NODE_ENV: 'production', ALLOW_PLACEHOLDER_MEDIA: '' });
    expect(result.status).toBe(1);
  });

  it('is not fooled by a flag that is nearly true', () => {
    // The same strictness the environment schema applies: 'true' and nothing else.
    for (const value of ['TRUE', 'True', '1', 'yes']) {
      const result = runGate({ NODE_ENV: 'production', ALLOW_PLACEHOLDER_MEDIA: value });
      expect(result.status, `ALLOW_PLACEHOLDER_MEDIA=${value} should not pass`).toBe(1);
    }
  });

  it('allows a production build when placeholders are shipped deliberately', () => {
    // We do need to deploy previews with stand-ins. What must not happen is deploying
    // them without having said so.
    const result = runGate({ NODE_ENV: 'production', ALLOW_PLACEHOLDER_MEDIA: 'true' });

    expect(result.status).toBe(0);
    expect(result.output).toContain('Shipping anyway');
  });

  it('names every offending image and where it renders', () => {
    // A gate that fails without saying what to fix just gets overridden.
    const result = runGate({ NODE_ENV: 'production', ALLOW_PLACEHOLDER_MEDIA: 'false' });

    for (const media of placeholderMedia()) {
      expect(result.output).toContain(media.id);
      expect(result.output).toContain(media.src);
    }
  });

  it('passes outside a production build, with a warning', () => {
    const result = runGate({ NODE_ENV: 'development', ALLOW_PLACEHOLDER_MEDIA: 'false' });

    expect(result.status).toBe(0);
    expect(result.output).toContain('Not a production build');
  });
});
