import { describe, expect, it } from 'vitest';
import { WEATHER_CODES } from '../domain/weatherCodes';
import { t } from '.';
import { describeWeather } from './weather';

describe('describeWeather', () => {
  it('describes a documented code', () => {
    expect(describeWeather(2)).toBe('Мінлива хмарність');
    expect(describeWeather(81)).toBe('Злива');
  });

  it('gives every documented code its own non-empty text', () => {
    const texts = WEATHER_CODES.map(describeWeather);
    expect(texts.filter((text) => text.trim() === '' || text === t.weather.unknown)).toEqual([]);
    // Two codes with the same text usually mean a copy-paste slip in uk.ts. If identical texts
    // are intended (e.g. 96 and 99 both "Гроза з градом"), this check fails by design:
    // replace it with an explicit list of the codes allowed to share a text.
    expect(new Set(texts).size).toBe(texts.length);
  });

  it.each([[4], [null]])('uses the neutral text for code %s', (code) => {
    expect(describeWeather(code)).toBe(t.weather.unknown);
  });
});
