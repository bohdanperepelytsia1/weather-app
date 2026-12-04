import { describe, expect, it } from 'vitest';
import { placeFromCity, placeSearch, readPlace } from './placeUrl';

const kyiv = {
  name: 'Київ',
  region: 'Місто Київ, Україна',
  latitude: 50.4547,
  longitude: 30.5238,
};

describe('place in the URL', () => {
  it('survives a round trip, Cyrillic included', () => {
    expect(readPlace(placeSearch(kyiv))).toEqual(kyiv);
  });

  it('keeps the region, so a shared link says which of the three "Київ" it is', () => {
    const search = placeSearch({ ...kyiv, region: 'Північна Дакота, США' });
    expect(readPlace(search)?.region).toBe('Північна Дакота, США');
  });

  it('accepts a link without a region', () => {
    expect(readPlace('?lat=50.45&lon=30.52&name=Kyiv')).toEqual({
      name: 'Kyiv',
      region: '',
      latitude: 50.45,
      longitude: 30.52,
    });
  });

  it('rounds coordinates to 4 digits (~11 m)', () => {
    const city = {
      id: 1,
      name: 'Київ',
      latitude: 50.45466,
      longitude: 30.5238,
      timezone: 'Europe/Kyiv',
      country: 'Україна',
      countryCode: 'UA',
      admin1: 'Місто Київ',
      featureCode: 'PPLC',
    };
    expect(placeFromCity(city, 'Місто Київ, Україна')).toMatchObject({
      latitude: 50.4547,
      longitude: 30.5238,
    });
  });

  it.each([
    ['', 'no parameters'],
    ['?lat=50&lon=30', 'no name'],
    ['?lat=50&lon=30&name=%20%20', 'blank name'],
    ['?lat=abc&lon=30&name=X', 'latitude is not a number'],
    ['?lat=&lon=30&name=X', 'empty latitude (Number("") is 0)'],
    ['?lat=91&lon=30&name=X', 'latitude out of range'],
    ['?lat=50&lon=-181&name=X', 'longitude out of range'],
    ['?lat=Infinity&lon=30&name=X', 'infinite latitude'],
  ])('ignores a broken link: %s (%s)', (search) => {
    expect(readPlace(search)).toBeUndefined();
  });

  it('trims a hand-edited name and caps its length', () => {
    const place = readPlace(`?lat=1&lon=2&name=${'я'.repeat(500)}`);
    expect(place?.name.length).toBeLessThanOrEqual(200);
  });
});
