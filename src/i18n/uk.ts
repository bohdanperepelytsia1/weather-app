import type { WeatherCode } from '../domain/weatherCodes';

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
  weather: {
    // Wording follows Ukrainian weather reports: "мряка" for drizzle, "злива" for rain showers.
    codes: {
      0: 'Ясно',
      1: 'Переважно ясно',
      2: 'Мінлива хмарність',
      3: 'Похмуро',
      45: 'Туман',
      48: 'Туман із памороззю',
      51: 'Слабка мряка',
      53: 'Мряка',
      55: 'Сильна мряка',
      56: 'Слабка крижана мряка',
      57: 'Сильна крижана мряка',
      61: 'Невеликий дощ',
      63: 'Дощ',
      65: 'Сильний дощ',
      66: 'Слабкий крижаний дощ',
      67: 'Сильний крижаний дощ',
      71: 'Невеликий сніг',
      73: 'Сніг',
      75: 'Сильний сніг',
      77: 'Дрібний сніг',
      80: 'Короткочасний дощ',
      81: 'Злива',
      82: 'Сильна злива',
      85: 'Короткочасний сніг',
      86: 'Сильний снігопад',
      95: 'Гроза',
      96: 'Гроза з невеликим градом',
      97: 'Сильна гроза',
      99: 'Гроза з сильним градом',
    } satisfies Record<WeatherCode, string>,
    unknown: 'Немає даних про погоду',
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
