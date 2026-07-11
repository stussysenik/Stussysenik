// Ordered prompt assembly (SPEC.md §9). The prompt text lives in versioned
// `prompts/*.md` files — a moat artifact diffed and evaled like code, never inline
// strings. `assemble` is pure over its sources so it unit-tests without the
// bundler; `buildMessages` binds it to the real files.
import { canonicalize } from '@makeanything/dsl';
import type { Doc } from '@makeanything/dsl';
import doctrine from '../../../prompts/doctrine.md?raw';
import editContext from '../../../prompts/edit-context.md?raw';
import vocabulary from '../../../prompts/vocabulary.md?raw';

export interface PromptSources {
  readonly doctrine: string;
  readonly vocabulary: string;
  readonly editContext: string;
}

export interface AssembleArgs {
  readonly intent: string;
  readonly exemplars?: readonly Doc[];
  readonly currentDoc?: Doc; // present ⇒ this is an edit
  readonly repairError?: string; // ZodError summary, appended on the repair attempt
}

export interface Messages {
  readonly system: string;
  readonly prompt: string;
}

export const PROMPT_SOURCES: PromptSources = { doctrine, vocabulary, editContext };

// System = doctrine → vocabulary → retrieved exemplars → (edits) current doc +
// preserve-ids. User = the intent verbatim, plus any repair note.
export function assemble(sources: PromptSources, args: AssembleArgs): Messages {
  const system: string[] = [sources.doctrine, sources.vocabulary];

  if (args.exemplars !== undefined && args.exemplars.length > 0) {
    const rendered = args.exemplars.map((doc) => canonicalize(doc)).join('\n\n');
    system.push(`# Retrieved exemplars\n\nStudy these structures, then design your own:\n\n${rendered}`);
  }

  if (args.currentDoc !== undefined) {
    system.push(`${sources.editContext}\n\n## Current document\n\n\`\`\`json\n${canonicalize(args.currentDoc)}\n\`\`\``);
  }

  const prompt =
    args.repairError === undefined
      ? args.intent
      : `${args.intent}\n\nYour previous attempt failed validation:\n${args.repairError}\nReturn a corrected document that satisfies the grammar.`;

  return { system: system.join('\n\n---\n\n'), prompt };
}

export function buildMessages(args: AssembleArgs): Messages {
  return assemble(PROMPT_SOURCES, args);
}
