// The generation endpoint. Streams NDJSON: one `partial` line per streamed tree
// so the canvas fills in live, then a terminal `final` (with the persisted DAG
// node and the stable-id diff) or `error`. The DAG write happens here, after
// validation — an invalid generation is surfaced, never persisted.
import { appendNode, getDocForNode } from '$lib/server/datagraph';
import type { EventInput, IntentKind } from '$lib/server/datagraph';
import { defaultDb } from '$lib/server/db';
import { diffDocs } from '$lib/server/diff';
import { runGeneration } from '$lib/server/generate';
import { retrieveExemplars } from '$lib/server/hints';
import type { Doc } from '@makeanything/dsl';
import type { RequestHandler } from './$types';

interface GenerateBody {
  readonly projectId: string;
  readonly parentId: string | null;
  readonly intent: string;
  readonly events?: readonly EventInput[];
}

export const POST: RequestHandler = async ({ request }) => {
  const body = (await request.json()) as GenerateBody;
  const db = defaultDb();
  const parentId = body.parentId ?? null;
  const currentDoc = parentId === null ? undefined : (getDocForNode(db, parentId) ?? undefined);
  const intentKind: IntentKind = currentDoc === undefined ? 'generate' : 'edit';

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown): void => controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
      try {
        let finalDoc: Doc | null = null;
        let attempts = 0;
        let failure: string | null = null;
        const exemplars = retrieveExemplars(body.intent);
        for await (const ev of runGeneration({ intent: body.intent, currentDoc, exemplars })) {
          if (ev.type === 'partial') send({ type: 'partial', doc: ev.doc });
          else if (ev.type === 'final') {
            finalDoc = ev.doc;
            attempts = ev.attempts;
          } else {
            failure = ev.message;
            attempts = ev.attempts;
          }
        }
        if (finalDoc !== null) {
          const node = appendNode(db, {
            projectId: body.projectId,
            parentId,
            author: 'model',
            intentKind,
            intent: body.intent,
            doc: finalDoc,
            events: body.events,
            now: Date.now(),
          });
          send({ type: 'final', node, doc: finalDoc, diff: diffDocs(currentDoc ?? null, finalDoc), attempts });
        } else {
          send({ type: 'error', message: failure ?? 'generation failed', attempts });
        }
      } catch (err) {
        send({ type: 'error', message: err instanceof Error ? err.message : 'unexpected error' });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' } });
};
