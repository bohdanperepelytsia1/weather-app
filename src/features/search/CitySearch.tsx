import { useId, useState, type FormEvent, type KeyboardEvent } from 'react';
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
}

/**
 * The search field (in the header) and what it found. On phones the results push the page
 * down; from the tablet width they drop over it, under the field.
 */
export function CitySearch({ onSelect }: CitySearchProps) {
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

  // Escape closes the results by clearing the field (only some browsers do it themselves).
  const clearOnEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && input !== '') setInput('');
  };

  const isEmpty = input.trim() === '';
  const cities = isSearchable ? query.data : undefined;
  const showError = isSearchable && query.isError;
  // Results of the previous term, kept while the new one loads: shown dimmed, never as "not found".
  const isStale = query.isPlaceholderData;

  let status = '';
  if (isEmpty) status = '';
  else if (!isSearchable) status = t.search.tooShort;
  else if (showError) status = '';
  else if (cities === undefined || isStale) status = t.search.searching;
  else if (cities.length > 0) status = formatCount(cities.length, t.search.found);

  return (
    <section className={styles.search}>
      <form role="search" onSubmit={handleSubmit}>
        {/* The placeholder shows what to type; the label is for screen readers. */}
        <label className="visually-hidden" htmlFor={inputId}>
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
          onKeyDown={clearOnEscape}
        />
      </form>

      <div className={styles.popup}>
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

        {cities?.length === 0 && !isStale && (
          <div className={styles.notFound}>
            <p className={styles.notFoundTitle}>
              {formatMessage(t.search.notFound, { query: term })}
            </p>
            <p className={styles.notFoundHint}>{t.search.notFoundHint}</p>
          </div>
        )}

        {cities !== undefined && cities.length > 0 && (
          <CityList cities={cities} onSelect={select} isStale={isStale} />
        )}
      </div>
    </section>
  );
}

function CityList({
  cities,
  onSelect,
  isStale,
}: {
  cities: readonly City[];
  onSelect: (city: City) => void;
  isStale: boolean;
}) {
  const ambiguous = ambiguousCityIds(cities);
  return (
    <ul
      className={isStale ? `${styles.results} ${styles.stale}` : styles.results}
      aria-label={t.search.resultsLabel}
      aria-busy={isStale}
    >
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
