import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import { X } from 'lucide-react';
import { config } from '../../config';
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
  /** Removed with the keyboard: focus moves to "Undo", since the pressed button is gone. */
  byKeyboard: boolean;
}

/** Names that occur more than once: only those chips need the region to tell them apart. */
function repeatedNames(places: readonly Place[]): Set<string> {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const { name } of places) {
    const key = name.toLocaleLowerCase();
    if (seen.has(key)) repeated.add(key);
    seen.add(key);
  }
  return repeated;
}

/**
 * Quick access to saved places: one row of chips that scrolls sideways, so the weather stays
 * on screen. Removing is immediate and can be undone for a while: no "are you sure" dialog
 * for an action that is easy to reverse.
 */
export function FavoritesList({ current, onChoose }: FavoritesListProps) {
  const { favorites, remove, restore, isPersistent } = useFavorites();
  const [removed, setRemoved] = useState<Removed>();
  // The offer does not disappear under the pointer or while it has focus.
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const undoRef = useRef<HTMLButtonElement>(null);
  const headingId = useId();
  const repeated = useMemo(() => repeatedNames(favorites), [favorites]);

  useEffect(() => {
    if (removed?.byKeyboard) undoRef.current?.focus();
  }, [removed]);

  const isPaused = isHovered || hasFocus;
  useEffect(() => {
    if (!removed || isPaused) return undefined;
    const timer = window.setTimeout(() => setRemoved(undefined), config.favorites.undoTimeoutMs);
    return () => window.clearTimeout(timer);
  }, [removed, isPaused]);

  if (favorites.length === 0 && !removed) return null;

  const handleRemove = (event: MouseEvent, place: Place, index: number) => {
    remove(place);
    // detail is the click count: 0 means the button was pressed with Enter or Space.
    setRemoved({ place, index, byKeyboard: event.detail === 0 });
  };

  const closeUndo = () => {
    setRemoved(undefined);
    setIsHovered(false);
    setHasFocus(false);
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
            const showRegion = place.region !== '' && repeated.has(place.name.toLocaleLowerCase());
            return (
              <li
                key={placeKey(place)}
                className={isCurrent ? `${styles.item} ${styles.current}` : styles.item}
              >
                <button
                  type="button"
                  className={styles.choose}
                  aria-current={isCurrent ? 'true' : undefined}
                  title={place.region === '' ? undefined : place.region}
                  onClick={() => onChoose(place)}
                >
                  <span className={styles.name}>{place.name}</span>
                  {/* The space keeps the accessible name "Одеса Техас, США", not "ОдесаТехас". */}
                  {showRegion && (
                    <>
                      {' '}
                      <span className={styles.region}>{place.region}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={formatMessage(t.favorites.removeCity, { city: place.name })}
                  onClick={(event) => handleRemove(event, place, index)}
                >
                  <X className={styles.removeIcon} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {/* Always present, so "… прибрано з обраних" is announced when it appears. */}
      <div
        className={styles.status}
        role="status"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setHasFocus(true)}
        onBlur={() => setHasFocus(false)}
      >
        {removed && (
          <p className={styles.undo}>
            {formatMessage(t.favorites.removed, { city: removed.place.name })}{' '}
            <button
              ref={undoRef}
              type="button"
              className={styles.undoButton}
              onClick={() => {
                restore(removed.place, removed.index);
                closeUndo();
              }}
            >
              {t.favorites.undo}
            </button>
          </p>
        )}
      </div>
      {!isPersistent && <p className={styles.warning}>{t.favorites.notPersistent}</p>}
    </section>
  );
}
