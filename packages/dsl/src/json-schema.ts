import { z } from 'zod';
import { docSchema } from './schema.ts';

// JSON Schema (draft 2020-12) generated from the Zod doc schema, used as the
// decoder grammar for Cerebras structured outputs (SPEC §3, §9). The schema IS
// the constraint that makes illegal layouts unrepresentable by the model.
export function docJsonSchema(): Record<string, unknown> {
  return z.toJSONSchema(docSchema, { target: 'draft-2020-12' }) as Record<string, unknown>;
}
