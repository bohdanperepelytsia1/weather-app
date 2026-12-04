/**
 * Single source of truth for settings that may change.
 * Texts live in src/i18n, visual values in src/styles/tokens.css.
 * Add only what is actually expected to change (YAGNI).
 */
export const config = {
  api: {
    // These domains are also listed in the CSP in deploy/nginx/weather.conf: change both together.
    geocodingUrl: 'https://geocoding-api.open-meteo.com/v1/search',
    forecastUrl: 'https://api.open-meteo.com/v1/forecast',
    requestTimeoutMs: 10_000,
  },
  search: {
    language: 'uk',
    minQueryLength: 2,
    maxResults: 10,
    debounceMs: 300,
  },
  forecast: {
    days: 7,
    units: {
      temperature: 'celsius',
      windSpeed: 'kmh',
      precipitation: 'mm',
    },
  },
  favorites: {
    // Bump the version when the stored shape changes: old data is then ignored, not misread.
    storageKey: 'weather.favorites.v1',
  },
  query: {
    staleTimeMs: 10 * 60_000,
    // Max automatic retries, only for errors a repeat can fix (see isRetryableError).
    retry: 2,
  },
} as const;

export type AppConfig = typeof config;
