/** All user-facing texts. Components must not contain UI strings. */
export const uk = {
  locale: 'uk-UA',
  app: {
    title: 'Погода',
    tagline: 'Погода зараз і прогноз на тиждень',
    searchHint: 'Знайдіть місто, щоб побачити погоду.',
  },
  time: {
    today: 'Сьогодні',
    tomorrow: 'Завтра',
  },
  footer: {
    attribution: 'Дані про погоду:',
    attributionLinkText: 'Open-Meteo.com',
    attributionUrl: 'https://open-meteo.com/',
  },
} as const;

type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

/** Shape every translation must follow (another language = another object of this type). */
export type Messages = Widen<typeof uk>;
