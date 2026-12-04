import type { AppConfig } from '../config';
import type { CompassPoint } from '../domain/wind';
import type { WeatherCode } from '../domain/weatherCodes';

type Choices = AppConfig['settings'];

/** All user-facing texts. Components must not contain UI strings. */
export const uk = {
  locale: 'uk-UA',
  app: {
    title: 'Погода',
    searchHint: 'Знайдіть місто, щоб побачити погоду.',
    documentTitle: '{city} · Погода',
  },
  search: {
    label: 'Місто',
    placeholder: 'Наприклад, Київ або Kyiv',
    tooShort: 'Введіть більше літер, щоб почати пошук.',
    searching: 'Шукаю…',
    // Plural forms for Intl.PluralRules('uk-UA'): 1 варіант, 3 варіанти, 5 варіантів.
    found: {
      one: 'Знайдено {count} варіант',
      few: 'Знайдено {count} варіанти',
      many: 'Знайдено {count} варіантів',
      other: 'Знайдено {count} варіанта',
    },
    resultsLabel: 'Знайдені місця',
    notFound: 'Нічого не знайдено за запитом «{query}».',
    // The geocoder finds "Кам'янець" with any apostrophe, but not "Камянець" without one.
    notFoundHint: 'Перевірте написання, зокрема апостроф, або введіть назву англійською.',
    errorTitle: 'Не вдалося виконати пошук',
  },
  favorites: {
    title: 'Обрані',
    // Toggle button: the name stays the same, aria-pressed says whether it is on.
    toggle: 'Обране місто',
    addHint: 'Додати в обрані',
    removeHint: 'Прибрати з обраних',
    removeCity: 'Прибрати {city} з обраних',
    removed: '{city} прибрано з обраних.',
    undo: 'Повернути',
    notPersistent: 'Браузер не дає зберегти обрані: вони зникнуть, коли ви закриєте вкладку.',
  },
  offline: {
    banner: 'Немає зʼєднання з інтернетом. Дані оновляться, щойно воно зʼявиться.',
  },
  // The installed app (manifest) and its updates.
  pwa: {
    name: 'Погода',
    description: 'Погода зараз і прогноз для будь-якого міста',
    updateAvailable: 'Доступна нова версія застосунку.',
    update: 'Оновити',
    later: 'Пізніше',
  },
  geo: {
    north: 'пн. ш.',
    south: 'пд. ш.',
    east: 'сх. д.',
    west: 'зх. д.',
  },
  errors: {
    // Neutral on purpose: Wi-Fi without internet looks "online" to the browser, so this may well
    // be the user's connection, not the service. Timeout and 5xx do blame the service.
    network: 'Не вдалося зʼєднатися. Перевірте інтернет або спробуйте пізніше.',
    timeout: 'Сервіс погоди довго не відповідає. Спробуйте ще раз.',
    tooManyRequests: 'Забагато запитів до сервісу погоди. Зачекайте хвилину й спробуйте ще раз.',
    server: 'Сервіс погоди тимчасово недоступний. Спробуйте трохи пізніше.',
    // 4xx and unexpected data: a repeat rarely helps, so do not promise that it will.
    badResponse:
      'Не вдалося обробити відповідь сервісу погоди. Якщо повтор не допоможе, спробуйте пізніше.',
    generic: 'Не вдалося отримати дані. Спробуйте ще раз.',
    retry: 'Повторити',
    retrying: 'Повторюю…',
  },
  time: {
    today: 'Сьогодні',
    tomorrow: 'Завтра',
  },
  forecast: {
    loading: 'Завантажую погоду…',
    errorTitle: 'Не вдалося завантажити погоду',
    now: 'Зараз',
    asOf: 'Станом на {time} за місцевим часом',
    // Saved data from another day: the date too, or "21:15" would look like today.
    asOfDay: 'Станом на {date}, {time} за місцевим часом',
    localTime: 'Місцевий час {time}',
    // A refresh failed but earlier data is still on screen: say how old it is.
    refreshFailed: 'Не вдалося оновити. Дані станом на {moment} за місцевим часом.',
    // Data older than a fresh answer (saved on an earlier visit, or offline): say how old.
    savedAt: 'Дані станом на {moment} за місцевим часом.',
    // Every saved forecast day has passed in the city: nothing left worth showing.
    outdatedTitle: 'Збережений прогноз застарів',
    outdated: 'Усі його дні вже минули. Оновіть прогноз, коли буде інтернет.',
    feelsLike: 'Відчувається як {value}',
    humidity: 'Вологість',
    wind: 'Вітер',
    precipitation: 'Опади',
    // Plural forms for Intl.PluralRules('uk-UA'): 1 день, 3 дні, 7 днів.
    title: {
      one: 'Прогноз на {count} день',
      few: 'Прогноз на {count} дні',
      many: 'Прогноз на {count} днів',
      other: 'Прогноз на {count} дня',
    },
    hourlyTitle: {
      one: 'Найближча {count} година',
      few: 'Найближчі {count} години',
      many: 'Найближчі {count} годин',
      other: 'Найближчі {count} години',
    },
    nowShort: 'Зараз',
    // A forecast day was chosen: its hours, e.g. "Завтра, 5 грудня — по годинах".
    dayHours: '{day}, {date} — по годинах',
    // Back from a chosen day to the next hours (wide screens, left column).
    showUpcoming: 'Найближчі години',
    noHours: 'Погодинних даних для цього дня немає.',
    // Arrows on the hourly strip, for a mouse.
    earlierHours: 'Раніші години',
    laterHours: 'Пізніші години',
    maxTemperature: 'Максимум',
    minTemperature: 'Мінімум',
    minCaption: 'мін',
    maxCaption: 'макс',
    precipitationChance: 'Ймовірність опадів',
    sunrise: 'Схід сонця',
    sunset: 'Захід сонця',
    polarNight: 'Полярна ніч',
    polarDay: 'Полярний день',
    daylight: 'Схід і захід сонця',
    daylightRange: '{sunrise} – {sunset}',
    noValue: '—',
    // Direction the wind blows from.
    windFrom: {
      n: 'північний',
      ne: 'північно-східний',
      e: 'східний',
      se: 'південно-східний',
      s: 'південний',
      sw: 'південно-західний',
      w: 'західний',
      nw: 'північно-західний',
    } satisfies Record<CompassPoint, string>,
  },
  // Labels for every unit in config.settings: adding a unit there without a label here does
  // not compile.
  units: {
    windSpeed: {
      kmh: 'км/год',
      ms: 'м/с',
      mph: 'миль/год',
      kn: 'вуз.',
    } satisfies Record<Choices['windSpeedUnits'][number], string>,
    precipitation: {
      mm: 'мм',
      inch: 'дюйм.',
    } satisfies Record<Choices['precipitationUnits'][number], string>,
  },
  settings: {
    open: 'Налаштування',
    title: 'Налаштування',
    close: 'Закрити',
    temperature: 'Температура',
    temperatureUnits: {
      celsius: '°C',
      fahrenheit: '°F',
    } satisfies Record<Choices['temperatureUnits'][number], string>,
    windSpeed: 'Швидкість вітру',
    precipitation: 'Опади',
    precipitationUnits: {
      mm: 'мм',
      inch: 'дюйми',
    } satisfies Record<Choices['precipitationUnits'][number], string>,
    days: 'Прогноз',
    dayOption: {
      one: '{count} день',
      few: '{count} дні',
      many: '{count} днів',
      other: '{count} дня',
    },
    hours: 'Погодинно',
    hourOption: {
      one: '{count} година',
      few: '{count} години',
      many: '{count} годин',
      other: '{count} години',
    },
    notPersistent:
      'Браузер не дає зберегти налаштування: вони діятимуть, доки ви не закриєте вкладку.',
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
