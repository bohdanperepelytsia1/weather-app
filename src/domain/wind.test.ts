import { describe, expect, it } from 'vitest';
import { compassPoint } from './wind';

describe('compassPoint', () => {
  it.each([
    [0, 'n'],
    [22, 'n'],
    [23, 'ne'],
    [90, 'e'],
    [180, 's'],
    [225, 'sw'],
    [308, 'nw'], // real value from the Kyiv fixture
    [337, 'nw'],
    [338, 'n'],
    [360, 'n'],
    [-90, 'w'],
    [450, 'e'],
  ])('%i° → %s', (degrees, expected) => {
    expect(compassPoint(degrees)).toBe(expected);
  });
});
