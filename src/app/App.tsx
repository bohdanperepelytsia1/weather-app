import { useEffect, useRef, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { City } from '../api/types';
import { CitySearch } from '../features/search/CitySearch';
import { cityDetails } from '../features/search/cityLabel';
import { WeatherPanel } from '../features/weather/WeatherPanel';
import { t } from '../i18n';
import { formatMessage } from '../i18n/format';
import { Layout } from '../ui/Layout';
import { placeFromCity } from './placeUrl';
import { createQueryClient } from './queryClient';
import { usePlace } from './usePlace';
import styles from './App.module.css';

export function App() {
  const [queryClient] = useState(createQueryClient);
  const [place, choosePlace] = usePlace();
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Focus moves only after a choice in the list, never on page load or Back.
  const focusAfterChoice = useRef(false);

  const handleSelect = (city: City) => {
    focusAfterChoice.current = true;
    choosePlace(placeFromCity(city, cityDetails(city)));
  };

  useEffect(() => {
    if (place && focusAfterChoice.current) headingRef.current?.focus();
    focusAfterChoice.current = false;
  }, [place]);

  useEffect(() => {
    document.title = place ? formatMessage(t.app.documentTitle, { city: place.name }) : t.app.title;
  }, [place]);

  return (
    <QueryClientProvider client={queryClient}>
      <Layout>
        <CitySearch onSelect={handleSelect} emptyHint={place ? undefined : t.app.searchHint} />
        {place && (
          <section className={styles.city} aria-labelledby="city-heading">
            <h2 id="city-heading" ref={headingRef} tabIndex={-1} className={styles.cityName}>
              {place.name}
            </h2>
            {place.region !== '' && <p className={styles.cityDetails}>{place.region}</p>}
            <div className={styles.weather}>
              <WeatherPanel coordinates={place} />
            </div>
          </section>
        )}
      </Layout>
    </QueryClientProvider>
  );
}
