import { useEffect, useRef, useState } from 'react';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { City } from '../api/types';
import { placeKey, type Place } from '../domain/place';
import { FavoriteToggle } from '../features/favorites/FavoriteToggle';
import { FavoritesProvider } from '../features/favorites/FavoritesContext';
import { FavoritesList } from '../features/favorites/FavoritesList';
import { CitySearch } from '../features/search/CitySearch';
import { SettingsProvider } from '../features/settings/SettingsContext';
import { SettingsMenu } from '../features/settings/SettingsMenu';
import { cityDetails } from '../features/search/cityLabel';
import { WeatherPanel } from '../features/weather/WeatherPanel';
import { t } from '../i18n';
import { formatMessage } from '../i18n/format';
import { Layout } from '../ui/Layout';
import { OfflineBanner } from '../ui/OfflineBanner';
import { createPersistence } from './persister';
import { placeFromCity } from './placeUrl';
import { createQueryClient } from './queryClient';
import { UpdatePrompt } from './UpdatePrompt';
import { useLastPlace } from './useLastPlace';
import { usePlace } from './usePlace';
import styles from './App.module.css';

export function App() {
  const [queryClient] = useState(createQueryClient);
  const [persistence] = useState(() => createPersistence());
  // A closed app writes no more saved data (see createQueryCacheStorage).
  useEffect(() => {
    persistence.storage.resume();
    return () => persistence.storage.pause();
  }, [persistence]);
  const [place, choosePlace] = usePlace();
  useLastPlace(place, choosePlace);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Focus moves only after a choice in the list, never on page load or Back.
  const focusAfterChoice = useRef(false);

  const choose = (next: Place) => {
    focusAfterChoice.current = true;
    choosePlace(next);
  };
  const handleSelect = (city: City) => choose(placeFromCity(city, cityDetails(city)));

  useEffect(() => {
    if (place && focusAfterChoice.current) headingRef.current?.focus();
    focusAfterChoice.current = false;
  }, [place]);

  useEffect(() => {
    document.title = place ? formatMessage(t.app.documentTitle, { city: place.name }) : t.app.title;
  }, [place]);

  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persistence.options}>
      <SettingsProvider>
        <FavoritesProvider>
          <Layout search={<CitySearch onSelect={handleSelect} />} headerActions={<SettingsMenu />}>
            <UpdatePrompt />
            <OfflineBanner />
            {!place && <p className={styles.hint}>{t.app.searchHint}</p>}
            <FavoritesList current={place} onChoose={choose} />
            {place && (
              <section className={styles.city} aria-labelledby="city-heading">
                {/* Another place starts fresh: no forecast day stays open from the last one. */}
                <WeatherPanel
                  key={placeKey(place)}
                  coordinates={place}
                  header={
                    <>
                      <div className={styles.cityHeader}>
                        <h2
                          id="city-heading"
                          ref={headingRef}
                          tabIndex={-1}
                          className={styles.cityName}
                        >
                          {place.name}
                        </h2>
                        <FavoriteToggle place={place} />
                      </div>
                      {place.region !== '' && <p className={styles.cityDetails}>{place.region}</p>}
                    </>
                  }
                />
              </section>
            )}
          </Layout>
        </FavoritesProvider>
      </SettingsProvider>
    </PersistQueryClientProvider>
  );
}
