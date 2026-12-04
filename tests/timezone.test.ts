import { describe, expect, it } from 'vitest';

// Guards the test setup itself: each Vitest project must really run in its own machine time zone,
// otherwise time-zone tests in src/domain would silently pass on the developer's machine only.
describe('test environment time zone', () => {
  it('matches the TZ configured for this project', () => {
    expect(process.env.TZ).toBeTruthy();
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(process.env.TZ);
  });
});
