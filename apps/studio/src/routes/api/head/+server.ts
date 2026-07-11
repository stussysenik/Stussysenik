// Rewind: move HEAD to any node and return the document it restores. HEAD is the
// only mutable pointer in the store; the nodes it walks are immutable.
import { getDocForNode, setHead } from '$lib/server/datagraph';
import { defaultDb } from '$lib/server/db';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
  const { projectId, nodeId } = (await request.json()) as { projectId: string; nodeId: string };
  const db = defaultDb();
  setHead(db, projectId, nodeId);
  return json({ head: nodeId, doc: getDocForNode(db, nodeId) });
};
