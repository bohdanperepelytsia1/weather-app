import { useId, useState, type FormEvent } from 'react';
import type { City } from '../../api/types';
import { ambiguousCityIds } from '../../domain/cities';
import { t } from '../../i18n';
import { formatCount, formatMessage } from '../../i18n/format';
import { ErrorState } from '../../ui/ErrorState';
import { cityDetails, formatCoordinates } from './cityLabel';
import { useCitySearch } from './useCitySearch';
import styles from './CitySearch.module.css';

interface CitySearchProps {
  onSelect: (city: City) => void;
  /** Shown under the empty field, e.g. while no city is chosen yet. */
  emptyHint?: string | undefined;
}

export function CitySearch({ onSelect, emptyHint }: CitySearchProps) {
  const [input, setInput] = useState('');
  const { term, isSearchable, query, flush } = useCitySearch(input);
  const inputId = useId();
  const statusId = useId();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    flush();
  };

  const select = (city: City) => {
    onSelect(city);
    setInput('');
  };

  const isEmpty = input.trim() === '';
  const cities = isSearchable ? query.data : undefined;
  const showError = isSearchable && query.isError;

  let status = '';
  if (isEmpty) status = emptyHint ?? '';
  else if (!isSearchable) status = t.search.tooShort;
  else if (showError) status = '';
  else if (cities === undefined) status = t.search.searching;
  else if (cities.length > 0) status = formatCount(cities.length, t.search.found);

  return (
    <section className={styles.search}>
      <form role="search" onSubmit={handleSubmit}>
        <label className={styles.label} htmlFor={inputId}>
          {t.search.label}
        </label>
        <input
          id={inputId}
          className={styles.input}
          type="search"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t.search.placeholder}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="search"
          aria-describedby={statusId}
        />
      </form>

      <p id={statusId} className={styles.status} role="status">
        {status}
      </p>

      {showError && (
        <ErrorState
          title={t.search.errorTitle}
          error={query.error}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      )}

      {cities?.length === 0 && (
        <div className={styles.notFound}>
          <p className={styles.notFoundTitle}>
            {formatMessage(t.search.notFound, { query: term })}
          </p>
          <p className={styles.notFoundHint}>{t.search.notFoundHint}</p>
        </div>
      )}

      {cities !== undefined && cities.length > 0 && <CityList cities={cities} onSelect={select} />}
    </section>
  );
}

function CityList({
  cities,
  onSelect,
}: {
  cities: readonly City[];
  onSelect: (city: City) => void;
}) {
  const ambiguous = ambiguousCityIds(cities);
  return (
    <ul className={styles.results} aria-label={t.search.resultsLabel}>
      {cities.map((city) => (
        <li key={city.id}>
          <button type="button" className={styles.result} onClick={() => onSelect(city)}>
            <span className={styles.name}>{city.name}</span>
            <span className={styles.details}>{cityDetails(city)}</span>
            {ambiguous.has(city.id) && (
              <span className={styles.details}>
                {formatCoordinates(city.latitude, city.longitude)}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}
