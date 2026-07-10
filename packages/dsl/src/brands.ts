import { z } from 'zod';

// Branded ids (SPEC §3.4, §13.4). Brands are compile-time only; at runtime a
// NodeId is a plain string constrained to 4+ chars of [a-z0-9-].
export const nodeId = z
  .string()
  .regex(/^[a-z0-9-]{4,}$/, 'NodeId must be 4+ characters of [a-z0-9-]')
  .brand('NodeId');

export type NodeId = z.infer<typeof nodeId>;

export type DocHash = string & { readonly __brand: 'DocHash' };
export type EvalPromptId = string & { readonly __brand: 'EvalPromptId' };
