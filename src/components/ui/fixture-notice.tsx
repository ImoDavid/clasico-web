/**
 * The banner that says the data on screen is not the hotel's.
 *
 * §2.8 forbids "a placeholder rate that could be mistaken for a real one", and the
 * fixture adapter will be serving deployed previews until phase 4 swaps it for the real
 * API. So for as long as fixtures are in use, every page says so in words — including to
 * the Hotel Manager reviewing a preview on their phone, who is exactly the person who
 * must not come away believing a rate was agreed.
 *
 * It disappears on its own: nothing toggles it, it is simply absent once
 * `HOTEL_API_ADAPTER` is `http`.
 *
 * A pure component on purpose — the layout reads the environment and passes the scenario
 * down, so nothing under `components/` touches configuration, and the layout does not
 * import the fixture dataset into every page's server bundle just to read a string.
 */
const NOTICE =
  'Room names, descriptions and rates on this site are development placeholders, not the hotel’s.';

export function FixtureNotice({ scenario }: { scenario: string }) {
  return (
    // No `role="status"`: this banner is static page furniture, not a live region, and
    // an aria-live role on content that never changes is noise for a screen reader.
    <div className="border-b border-warning/30 bg-warning-surface px-4 py-2 text-center text-xs text-text">
      <strong className="font-semibold">Development data.</strong> {NOTICE}
      {scenario !== 'default' && (
        <>
          {' '}
          Scenario: <code className="font-mono">{scenario}</code>.
        </>
      )}
    </div>
  );
}
