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
    // The hourly strip under "Зараз": how many hours ahead.
    hours: 24,
    units: {
      temperature: 'celsius',
      windSpeed: 'kmh',
      precipitation: 'mm',
    },
  },
  // What the user may choose in "Налаштування". The defaults are config.forecast above.
  settings: {
    temperatureUnits: ['celsius', 'fahrenheit'],
    windSpeedUnits: ['kmh', 'ms', 'mph', 'kn'],
    precipitationUnits: ['mm', 'inch'],
    // Open-Meteo gives up to 16 days.
    days: [3, 7, 14, 16],
    hours: [12, 24, 48],
  },
  storage: {
    // Bump the version when the stored shape changes: old data is then ignored, not misread.
    favoritesKey: 'weather.favorites.v1',
    // The start screen opens the last city (docs/PLAN.md, decisions).
    lastPlaceKey: 'weather.lastPlace.v1',
    settingsKey: 'weather.settings.v1',
    // Saved forecasts for offline use. They are stored in the shape of src/api/types.ts: bump
    // the version when that shape changes.
    queryCacheKey: 'weather.queryCache.v1',
  },
  favorites: {
    // How long "Київ прибрано з обраних. Повернути" stays (paused while hovered or focused).
    undoTimeoutMs: 6_000,
  },
  pwa: {
    // A tab left open asks for a new version this often; the browser alone checks only on
    // navigation, so a day-long tab would miss a deploy.
    updateCheckMs: 60 * 60_000,
  },
  query: {
    staleTimeMs: 10 * 60_000,
    // Max automatic retries, only for errors a repeat can fix (see isRetryableError).
    retry: 2,
    // How long a saved forecast is kept for offline use. A week-old forecast has few days left
    // to show. The query cache keeps data at least this long (gcTime), or it is gone before saved.
    persistMaxAgeMs: 7 * 24 * 60 * 60_000,
  },
} as const;

export type AppConfig = typeof config;
