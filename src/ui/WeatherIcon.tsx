import {
  CircleHelp,
  CloudDrizzle,
  CloudFog,
  CloudHail,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  Cloudy,
  Moon,
  Snowflake,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import type { WeatherIcon as WeatherIconName } from '../domain/weatherCodes';
import styles from './WeatherIcon.module.css';

/** Every icon from domain/weatherCodes must have a picture: a missing key does not compile. */
const ICONS: Record<WeatherIconName, LucideIcon> = {
  'clear-day': Sun,
  'clear-night': Moon,
  'mostly-clear-day': CloudSun,
  'mostly-clear-night': CloudMoon,
  'partly-cloudy-day': CloudSun,
  'partly-cloudy-night': CloudMoon,
  overcast: Cloudy,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  'freezing-rain': CloudHail, // ice pellets: the closest picture to freezing rain
  rain: CloudRain,
  showers: CloudRainWind,
  snow: CloudSnow,
  'snow-showers': Snowflake,
  thunderstorm: CloudLightning,
  'thunderstorm-hail': CloudLightning,
  unknown: CircleHelp,
};

const SUNNY: ReadonlySet<WeatherIconName> = new Set([
  'clear-day',
  'mostly-clear-day',
  'partly-cloudy-day',
]);

interface WeatherIconProps {
  icon: WeatherIconName;
  size: 'md' | 'lg';
}

/**
 * Decorative: the weather is always also written as text next to it. Lucide already hides icons
 * without an accessible name; aria-hidden is explicit so a library change cannot expose them.
 */
export function WeatherIcon({ icon, size }: WeatherIconProps) {
  const Icon = ICONS[icon];
  const tone = SUNNY.has(icon) ? styles.sunny : styles.neutral;
  return (
    <Icon className={`${styles.icon} ${styles[size]} ${tone}`} aria-hidden focusable={false} />
  );
}
