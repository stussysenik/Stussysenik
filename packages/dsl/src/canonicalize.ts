import type { Doc } from './schema.ts';

// Deterministic JSON for hashing (SPEC §3, §8): sorted object keys, no
// whitespace, numbers in shortest round-trip form, undefined keys omitted.
// Same document → identical string, forever. Operates on a parsed Doc.
export function canonicalize(doc: Doc): string {
  return stableStringify(doc);
}

function stableStringify(value: unknown): string {
  if (value === null) return 'null';
  switch (typeof value) {
    case 'number':
      return numberToken(value);
    case 'boolean':
      return value ? 'true' : 'false';
    case 'string':
      return JSON.stringify(value);
    case 'object':
      break;
    default:
      throw new Error(`canonicalize: unsupported value of type ${typeof value}`);
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const entries = Object.keys(record)
    .toSorted()
    .map((key) => {
      const v = record[key];
      return v === undefined ? undefined : `${JSON.stringify(key)}:${stableStringify(v)}`;
    })
    .filter((entry): entry is string => entry !== undefined);
  return `{${entries.join(',')}}`;
}

function numberToken(n: number): string {
  if (!Number.isFinite(n)) throw new Error('canonicalize: non-finite number');
  return Object.is(n, -0) ? '0' : JSON.stringify(n);
}
