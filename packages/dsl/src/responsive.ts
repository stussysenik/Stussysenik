import { z } from 'zod';

// The three pre-baked devices (SPEC §3.1). Fixed; not configurable in v1.
export const DEVICES = { mobile: 390, tablet: 834, desktop: 1440 } as const;
export type Device = keyof typeof DEVICES;
export const DEVICE_ORDER = ['mobile', 'tablet', 'desktop'] as const;

// Responsive<T> = T | { base; tablet?; desktop? } — mobile-first cascade (SPEC §3.2).
export type Responsive<T> = T | { base: T; tablet?: T; desktop?: T };

// Schema factory. Used by every responsive field so the cascade shape is defined
// once. Order matters: the wrapper object is tried before the bare value so an
// object T is never mistaken for a wrapper (no T in this DSL owns a `base` key).
export function responsive<T extends z.ZodTypeAny>(inner: T) {
  return z.union([
    z.strictObject({ base: inner, tablet: inner.optional(), desktop: inner.optional() }),
    inner,
  ]);
}

function isWrapper<T>(r: Responsive<T>): r is { base: T; tablet?: T; desktop?: T } {
  return typeof r === 'object' && r !== null && 'base' in r;
}

// Resolve a responsive value for a device. The single cascade implementation —
// solver and renderers MUST use this, never re-derive it (SPEC §3.2).
export function resolve<T>(r: Responsive<T>, device: Device): T {
  if (!isWrapper(r)) return r;
  if (device === 'desktop') return r.desktop ?? r.tablet ?? r.base;
  if (device === 'tablet') return r.tablet ?? r.base;
  return r.base;
}
