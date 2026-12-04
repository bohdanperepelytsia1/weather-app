import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { isSamePlace, placeKey, type Place } from '../../domain/place';
import { t } from '../../i18n';
import { formatMessage } from '../../i18n/format';
import { useFavorites } from './useFavorites';
import styles from './FavoritesList.module.css';

interface FavoritesListProps {
  current: Place | undefined;
  onChoose: (place: Place) => void;
}

interface Removed {
  place: Place;
  index: number;
}

/**
 * Quick access to saved places. Removing is immediate and can be undone: no "are you sure"
 * dialog for an action that is easy to reverse.
 */
export function FavoritesList({ current, onChoose }: FavoritesListProps) {
  const { favorites, remove, restore, isPersistent } = useFavorites();
  const [removed, setRemoved] = useState<Removed>();
  const undoRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();

  // The removed item's button is gone: keep keyboard focus on the undo offer.
  useEffect(() => {
    if (removed) undoRef.current?.focus();
  }, [removed]);

  if (favorites.length === 0 && !removed) return null;

  const handleRemove = (place: Place, index: number) => {
    remove(place);
    setRemoved({ place, index });
  };

  return (
    <section className={styles.favorites} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.heading}>
        {t.favorites.title}
      </h2>
      {favorites.length > 0 && (
        <ul className={styles.list}>
          {favorites.map((place, index) => {
            const isCurrent = current !== undefined && isSamePlace(place, current);
            return (
              <li
                key={placeKey(place)}
                className={isCurrent ? `${styles.item} ${styles.current}` : styles.item}
              >
                <button
                  type="button"
                  className={styles.choose}
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => onChoose(place)}
                >
                  <span className={styles.name}>{place.name}</span>
                  {place.region !== '' && <span className={styles.region}>{place.region}</span>}
                </button>
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={formatMessage(t.favorites.removeCity, { city: place.name })}
                  onClick={() => handleRemove(place, index)}
                >
                  <X className={styles.removeIcon} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {removed && (
        <p className={styles.undo} role="status">
          {formatMessage(t.favorites.removed, { city: removed.place.name })}{' '}
          <button
            ref={undoRef}
            type="button"
            className={styles.undoButton}
            onClick={() => {
              restore(removed.place, removed.index);
              setRemoved(undefined);
            }}
          >
            {t.favorites.undo}
          </button>
        </p>
      )}
      {!isPersistent && <p className={styles.warning}>{t.favorites.notPersistent}</p>}
    </section>
  );
}
