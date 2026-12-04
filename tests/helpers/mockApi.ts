import forecastKyiv from '../fixtures/forecast-kyiv.json';
import kyiv from '../fixtures/geocoding-kyiv.json';
import springfield from '../fixtures/geocoding-springfield.json';
import { config } from '../../src/config';
import { mockFetch } from './fetchMock';

/**
 * The whole Open-Meteo API from real responses: geocoding answers "Springfield" or "Київ",
 * every forecast request gets the Kyiv forecast.
 */
export function mockApi() {
  return mockFetch((input) => {
    const url = new URL(String(input));
    const body = url.href.startsWith(config.api.forecastUrl)
      ? forecastKyiv
      : url.searchParams.get('name') === 'Springfield'
        ? springfield
        : kyiv;
    return Promise.resolve(
      new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }),
    );
  });
}
