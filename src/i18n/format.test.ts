import { describe, expect, it } from 'vitest';
import { formatCount, formatMessage } from './format';

const FORMS = {
  one: '{count} варіант',
  few: '{count} варіанти',
  many: '{count} варіантів',
  other: '{count} варіанта',
};

describe('formatCount', () => {
  it.each([
    [1, '1 варіант'],
    [2, '2 варіанти'],
    [4, '4 варіанти'],
    [5, '5 варіантів'],
    [10, '10 варіантів'],
    [11, '11 варіантів'],
    [12, '12 варіантів'],
    [21, '21 варіант'],
    [22, '22 варіанти'],
  ])('%i → "%s"', (count, expected) => {
    expect(formatCount(count, FORMS)).toBe(expected);
  });
});

describe('formatMessage', () => {
  it('fills placeholders and leaves unknown ones visible', () => {
    expect(formatMessage('«{query}»: {missing}', { query: 'Київ' })).toBe('«Київ»: {missing}');
  });
});
