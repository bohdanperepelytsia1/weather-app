/** Where one day's min..max sits on the week's scale, in percent of the bar. */
export interface RangeBar {
  start: number;
  width: number;
}

interface DayTemperatures {
  temperatureMin: number | null;
  temperatureMax: number | null;
}

const PERCENT = 100;

/**
 * Range bars for a forecast, all on one scale: the coldest minimum to the warmest maximum of
 * the shown days, so a warm day visibly sits further right than a cold one. A day without
 * both temperatures gets no bar (undefined), and does not stretch the scale.
 */
export function temperatureRanges(days: readonly DayTemperatures[]): (RangeBar | undefined)[] {
  const known = days.filter(
    (day): day is { temperatureMin: number; temperatureMax: number } =>
      day.temperatureMin !== null && day.temperatureMax !== null,
  );
  if (known.length === 0) return days.map(() => undefined);

  const low = Math.min(...known.map((day) => day.temperatureMin));
  const high = Math.max(...known.map((day) => day.temperatureMax));
  const span = high - low;

  return days.map(({ temperatureMin: min, temperatureMax: max }) => {
    if (min === null || max === null) return undefined;
    // Every day at the same temperature: one full bar each, not a division by zero.
    if (span === 0) return { start: 0, width: PERCENT };
    return { start: ((min - low) / span) * PERCENT, width: ((max - min) / span) * PERCENT };
  });
}
