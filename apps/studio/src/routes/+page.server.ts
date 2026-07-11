// Open the studio into its single project, hydrating the canvas at HEAD and the
// history rail from the DAG. Everything here comes straight from SQLite, so a
// restart lands the user exactly where they left off.
import { ensureProject, getDocForNode, getHead, listNodes } from '$lib/server/datagraph';
import { defaultDb } from '$lib/server/db';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
  const db = defaultDb();
  const projectId = ensureProject(db, Date.now());
  const head = getHead(db, projectId);
  return {
    projectId,
    head,
    doc: head === null ? null : getDocForNode(db, head),
    nodes: listNodes(db, projectId),
  };
};
