import { expect, it } from 'vitest';
import { isShown, matches } from './ListTools';

it('finds rows by every typed word, in any order and field', () => {
  expect(matches('', 'Oud Wood')).toBe(true);
  expect(matches('wood OUD', 'Oud Wood', null)).toBe(true);
  expect(matches('oud 98', 'Oud Wood', '98765')).toBe(true);
  expect(matches('rose', 'Oud Wood', undefined)).toBe(false);
});

it('filters shown and hidden rows', () => {
  expect(isShown('', false)).toBe(true);
  expect(isShown('on', false)).toBe(false);
  expect(isShown('off', false)).toBe(true);
});
