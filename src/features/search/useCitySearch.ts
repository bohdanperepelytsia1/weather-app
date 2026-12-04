import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { isSearchableQuery, normalizeQuery, searchCities } from '../../api/geocoding';
import { config } from '../../config';
import { rankCities } from '../../domain/cities';
import { useDebouncedValue } from './useDebouncedValue';

/**
 * City search while the user types.
 *
 * - waits config.search.debounceMs after the last keystroke;
 * - every search term is its own query key, so a late answer for an old term can never replace
 *   the results of a newer one;
 * - when the term changes, TanStack Query aborts the old request through `signal`;
 * - while the new term loads, the previous results stay on screen (`isPlaceholderData`)
 *   instead of the list disappearing on every keystroke;
 * - districts go after places (rankCities).
 */
export function useCitySearch(input: string) {
  const current = normalizeQuery(input);
  const [term, flush] = useDebouncedValue(current, config.search.debounceMs);

  const query = useQuery({
    queryKey: ['geocoding', term],
    queryFn: ({ signal }) => searchCities(term, signal),
    enabled: isSearchableQuery(term),
    placeholderData: keepPreviousData,
    select: rankCities,
  });

  return {
    /** The term the shown results belong to (may lag behind the input while typing). */
    term,
    /** Whether the current input is long enough to search for. */
    isSearchable: isSearchableQuery(current),
    query,
    flush,
  };
}
