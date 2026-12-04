import { describe, expect, it } from 'vitest';

// Guards the test setup itself: each Vitest project must really run in its own machine time zone,
// otherwise time-zone tests in src/domain would silently pass on the developer's machine only.
describe('test environment time zone', () => {
  it('matches the TZ configured for this project', () => {
    const configured = process.env.TZ;
    expect(configured).toBeTruthy();
    // Compare canonical names: ICU reports Europe/Kyiv as its CLDR canonical "Europe/Kiev".
    const canonical = new Intl.DateTimeFormat('en-US', { timeZone: configured }).resolvedOptions()
      .timeZone;
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(canonical);
  });
});
