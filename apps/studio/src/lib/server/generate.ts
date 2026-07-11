// The generation pipeline (SPEC.md §9): assemble prompt → schema-constrained
// streaming → validate/repair → emit events. It is an async generator so the
// route can forward `partial` events to the canvas as they arrive and act on the
// terminal `final`/`error`. The mock and live models flow through the identical
// `streamObject` call; only `defaultFactory` differs.
import { docJsonSchema, docSchema } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import { jsonSchema, streamObject } from 'ai';
import type { LanguageModel } from 'ai';
import { useMock } from './config.ts';
import { mockCreateDoc, mockEditDoc } from './mock-doc.ts';
import { buildMessages } from './prompt.ts';
import { liveModel, mockModel } from './providers.ts';

export type GenEvent =
  | { readonly type: 'partial'; readonly doc: unknown }
  | { readonly type: 'final'; readonly doc: Doc; readonly attempts: number }
  | { readonly type: 'error'; readonly message: string; readonly attempts: number };

export interface GenerateArgs {
  readonly intent: string;
  readonly currentDoc?: Doc; // present ⇒ edit
  readonly exemplars?: readonly Doc[];
  readonly signal?: AbortSignal;
}

// A model per attempt — the seam that lets tests inject a failing-then-fixed model
// to exercise the repair loop deterministically.
export type ModelFactory = (attempt: number) => LanguageModel;

const MAX_ATTEMPTS = 2;
const DOC_SCHEMA = jsonSchema<Doc>(docJsonSchema());

function defaultFactory(args: GenerateArgs): ModelFactory {
  if (!useMock()) return () => liveModel();
  const target = args.currentDoc === undefined ? mockCreateDoc() : mockEditDoc(args.currentDoc);
  return () => mockModel(target);
}

// The ZodError type without depending on zod directly — derived from the schema
// the studio already owns transitively, so the studio needs no zod dependency.
type ParseError = Extract<ReturnType<typeof docSchema.safeParse>, { success: false }>['error'];

function summarize(error: ParseError): string {
  return error.issues
    .slice(0, 10)
    .map((issue) => `- ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
}

export async function* runGeneration(args: GenerateArgs, factory: ModelFactory = defaultFactory(args)): AsyncGenerator<GenEvent> {
  let repairError: string | undefined;

  // The attempts are sequential by design: attempt 2 runs only if attempt 1
  // failed, and each stream must be consumed in order to yield skeletons live.
  /* eslint-disable no-await-in-loop */
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const messages = buildMessages({ intent: args.intent, currentDoc: args.currentDoc, exemplars: args.exemplars, repairError });
    const result = streamObject({
      model: factory(attempt),
      schema: DOC_SCHEMA,
      system: messages.system,
      prompt: messages.prompt,
      abortSignal: args.signal,
    });

    let last: unknown;
    for await (const partial of result.partialObjectStream) {
      last = partial;
      yield { type: 'partial', doc: partial };
    }

    // parseDoc is the authoritative gate; `streamObject`'s own validation may
    // reject (its promise throws) — fall back to the last partial and let us judge.
    let raw: unknown = last;
    try {
      raw = await result.object;
    } catch {
      raw = last;
    }

    const parsed = docSchema.safeParse(raw);
    if (parsed.success) {
      yield { type: 'final', doc: parsed.data, attempts: attempt };
      return;
    }
    repairError = summarize(parsed.error);
    if (attempt === MAX_ATTEMPTS) {
      yield { type: 'error', message: repairError, attempts: attempt };
      return;
    }
  }
  /* eslint-enable no-await-in-loop */
}
