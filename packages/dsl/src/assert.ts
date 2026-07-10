// Exhaustiveness helper (SPEC §13.3). Every switch over a discriminated union
// ends with `assertNever(x)` so adding a variant fails compilation everywhere it
// is not handled.
export function assertNever(value: never, message = 'Unexpected variant'): never {
  throw new Error(`${message}: ${JSON.stringify(value)}`);
}
