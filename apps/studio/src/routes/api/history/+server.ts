// Re-read the DAG after a generation or rewind — the rail's single source of
// truth is always the store, never client-side bookkeeping.
import { getHead, listNodes } from '$lib/server/datagraph';
import { defaultDb } from '$lib/server/db';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) => {
  const projectId = url.searchParams.get('project');
  if (projectId === null) error(400, 'missing project');
  const db = defaultDb();
  return json({ head: getHead(db, projectId), nodes: listNodes(db, projectId) });
};
