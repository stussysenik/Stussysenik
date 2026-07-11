// @makeanything/exemplars — the taste corpus + tag retrieval. Zero runtime deps
// beyond the DSL (SPEC §7). Fragments are validated at module load in `corpus.ts`.
export { CORPUS } from './corpus.ts';
export { retrieve } from './retrieve.ts';
export { AESTHETICS } from './types.ts';
export type { Aesthetic, Exemplar } from './types.ts';

import { CORPUS } from './corpus.ts';

export const EXEMPLAR_COUNT = CORPUS.length;
