import { describe, expect, it } from 'vitest';
import { temperatureRanges } from './temperatureRange';

const day = (temperatureMin: number | null, temperatureMax: number | null) => ({
  temperatureMin,
  temperatureMax,
});

describe('temperatureRanges', () => {
  it('puts every day on the week scale, coldest minimum to warmest maximum', () => {
    // Week: −10..+10, a 20-degree scale.
    expect(temperatureRanges([day(-10, 0), day(-5, 10), day(0, 5)])).toEqual([
      { start: 0, width: 50 },
      { start: 25, width: 75 },
      { start: 50, width: 25 },
    ]);
  });

  it('a day without temperatures gets no bar and does not stretch the scale', () => {
    expect(temperatureRanges([day(0, 10), day(null, 40), day(-30, null)])).toEqual([
      { start: 0, width: 100 },
      undefined,
      undefined,
    ]);
  });

  it('a week at one temperature: full bars, no division by zero', () => {
    expect(temperatureRanges([day(3, 3), day(3, 3)])).toEqual([
      { start: 0, width: 100 },
      { start: 0, width: 100 },
    ]);
  });

  it('no temperatures at all: no bars', () => {
    expect(temperatureRanges([day(null, null)])).toEqual([undefined]);
    expect(temperatureRanges([])).toEqual([]);
  });
});
