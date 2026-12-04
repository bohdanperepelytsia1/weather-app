import { Star } from 'lucide-react';
import type { Place } from '../../domain/place';
import { t } from '../../i18n';
import { useFavorites } from './useFavorites';
import styles from './FavoriteToggle.module.css';

/** Star next to the city name. A toggle: the name stays, aria-pressed carries the state. */
export function FavoriteToggle({ place }: { place: Place }) {
  const { isFavorite, add, remove } = useFavorites();
  const active = isFavorite(place);
  return (
    <button
      type="button"
      className={styles.toggle}
      aria-pressed={active}
      aria-label={t.favorites.toggle}
      title={active ? t.favorites.removeHint : t.favorites.addHint}
      onClick={() => (active ? remove(place) : add(place))}
    >
      <Star className={active ? `${styles.icon} ${styles.active}` : styles.icon} aria-hidden />
    </button>
  );
}
