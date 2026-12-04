import { useEffect, useRef, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { City } from '../api/types';
import { CitySearch } from '../features/search/CitySearch';
import { cityDetails } from '../features/search/cityLabel';
import { t } from '../i18n';
import { Layout } from '../ui/Layout';
import { createQueryClient } from './queryClient';
import styles from './App.module.css';

export function App() {
  const [queryClient] = useState(createQueryClient);
  // Stage 6 moves the selected city into the URL and shows its weather here.
  const [city, setCity] = useState<City>();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The chosen result disappears with the list: move focus to what replaced it.
  useEffect(() => {
    if (city) headingRef.current?.focus();
  }, [city]);

  return (
    <QueryClientProvider client={queryClient}>
      <Layout>
        <CitySearch onSelect={setCity} emptyHint={city ? undefined : t.app.searchHint} />
        {city && (
          <section className={styles.city} aria-labelledby="city-heading">
            <h2 id="city-heading" ref={headingRef} tabIndex={-1} className={styles.cityName}>
              {city.name}
            </h2>
            <p className={styles.cityDetails}>{cityDetails(city)}</p>
          </section>
        )}
      </Layout>
    </QueryClientProvider>
  );
}
