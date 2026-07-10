import { expect, test } from 'vitest';
import { DEVICES, SPACING, SECTION_ROLES, TEXT_LEVELS } from './index.ts';

test('barrel exports the vocabulary constants', () => {
  expect(DEVICES).toEqual({ mobile: 390, tablet: 834, desktop: 1440 });
  expect(SPACING).toContain(64);
  expect(SECTION_ROLES).toContain('hero');
  expect(TEXT_LEVELS).toContain('display');
});
