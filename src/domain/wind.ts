/** Eight compass points, clockwise from north. */
export const COMPASS_POINTS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
export type CompassPoint = (typeof COMPASS_POINTS)[number];

const DEGREES_IN_CIRCLE = 360;
const SECTOR_DEGREES = DEGREES_IN_CIRCLE / COMPASS_POINTS.length;

/**
 * Compass point the wind blows FROM (meteorological convention, as Open-Meteo reports it).
 * Each point covers ±22.5°: 338°–22° is north.
 */
export function compassPoint(degrees: number): CompassPoint {
  const normalized = ((degrees % DEGREES_IN_CIRCLE) + DEGREES_IN_CIRCLE) % DEGREES_IN_CIRCLE;
  const index = Math.round(normalized / SECTOR_DEGREES) % COMPASS_POINTS.length;
  return COMPASS_POINTS[index] ?? 'n';
}
