import { formatWeekday, relativeDay } from '../../domain/time';
import { t } from '../../i18n';

/** Forecast day title: "Сьогодні", "Завтра" or the capitalized weekday ("Пʼятниця"). */
export function formatDayLabel(date: string, cityToday: string): string {
  const relative = relativeDay(date, cityToday);
  if (relative) return t.time[relative];
  const weekday = formatWeekday(date, t.locale);
  return weekday.charAt(0).toLocaleUpperCase(t.locale) + weekday.slice(1);
}
