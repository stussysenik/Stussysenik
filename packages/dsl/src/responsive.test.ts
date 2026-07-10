import { describe, expect, test } from 'vitest';
import { resolve } from './responsive.ts';

describe('resolve — mobile-first cascade (SPEC §3.2)', () => {
  test('a bare value resolves to itself on every device', () => {
    for (const device of ['mobile', 'tablet', 'desktop'] as const) {
      expect(resolve(16, device)).toBe(16);
    }
  });

  test('mobile always takes base', () => {
    expect(resolve({ base: 'a', tablet: 'b', desktop: 'c' }, 'mobile')).toBe('a');
  });

  test('tablet takes tablet, else falls back to base', () => {
    expect(resolve({ base: 'a', tablet: 'b' }, 'tablet')).toBe('b');
    expect(resolve({ base: 'a', desktop: 'c' }, 'tablet')).toBe('a');
  });

  test('desktop cascades desktop → tablet → base', () => {
    expect(resolve({ base: 'a' }, 'desktop')).toBe('a');
    expect(resolve({ base: 'a', tablet: 'b' }, 'desktop')).toBe('b');
    expect(resolve({ base: 'a', tablet: 'b', desktop: 'c' }, 'desktop')).toBe('c');
  });

  test('an object-typed value without a base key is treated as bare', () => {
    const size = { kind: 'px', value: 100 } as const;
    expect(resolve(size, 'desktop')).toEqual(size);
    expect(resolve(size, 'mobile')).toEqual(size);
  });
});
