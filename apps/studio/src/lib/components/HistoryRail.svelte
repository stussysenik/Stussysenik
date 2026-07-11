<script lang="ts">
  import type { HistoryNode, Studio } from '$lib/client/studio.svelte';

  let { studio }: { studio: Studio } = $props();

  interface Row {
    node: HistoryNode;
    lane: number;
    isFork: boolean;
  }

  const rows = $derived(computeLanes(studio.nodes));

  // Lane assignment: a node's first child continues its lane; every later child
  // opens a new lane — that fork is the visible branch in the timeline.
  function computeLanes(nodes: readonly HistoryNode[]): Row[] {
    const lane = new Map<string, number>();
    const gaveLane = new Set<string>();
    let next = 0;
    const out: Row[] = [];
    for (const node of nodes) {
      let assigned: number;
      let isFork = false;
      if (node.parent_id === null) {
        assigned = next++;
      } else if (!gaveLane.has(node.parent_id)) {
        assigned = lane.get(node.parent_id) ?? 0;
        gaveLane.add(node.parent_id);
      } else {
        assigned = next++;
        isFork = true;
      }
      lane.set(node.id, assigned);
      out.push({ node, lane: assigned, isFork });
    }
    return out;
  }

  function excerpt(node: HistoryNode): string {
    const text = node.intent.length > 42 ? `${node.intent.slice(0, 42)}…` : node.intent;
    return text.length > 0 ? text : node.intent_kind;
  }

  function time(ms: number): string {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  function keptLabel(): string | null {
    if (studio.lastDiff === null) return null;
    const { untouched, changed, added } = studio.lastDiff;
    const bits = [`${untouched.length} kept`];
    if (changed.length > 0) bits.push(`${changed.length} changed`);
    if (added.length > 0) bits.push(`${added.length} new`);
    return bits.join(' · ');
  }
</script>

<aside class="flex w-72 shrink-0 flex-col border-r border-neutral-200 bg-white">
  <header class="border-b border-neutral-200 px-4 py-3">
    <h2 class="text-xs font-semibold uppercase tracking-wider text-neutral-500">History</h2>
  </header>
  <div class="flex-1 overflow-y-auto p-2" data-testid="history">
    {#if rows.length === 0}
      <p class="px-2 py-4 text-xs text-neutral-400">No versions yet.</p>
    {/if}
    <ol>
      {#each rows as row (row.node.id)}
        {@const isHead = row.node.id === studio.head}
        <li style="margin-left: {row.lane * 16}px">
          <button
            onclick={() => studio.rewind(row.node.id)}
            data-testid="history-node"
            data-node-id={row.node.id}
            data-head={isHead}
            class="my-0.5 flex w-full items-start gap-2 rounded-md border px-2.5 py-2 text-left transition-colors {isHead
              ? 'border-neutral-900 bg-neutral-900 text-white'
              : 'border-transparent text-neutral-700 hover:border-neutral-200 hover:bg-neutral-50'}"
          >
            <span
              class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold {isHead
                ? 'bg-white text-neutral-900'
                : row.node.author === 'model'
                  ? 'bg-neutral-200 text-neutral-600'
                  : 'bg-[var(--ma-accent)] text-white'}"
              title={row.node.author}
            >
              {row.node.author === 'model' ? 'M' : 'U'}
            </span>
            <span class="min-w-0 flex-1">
              <span class="flex items-center gap-1.5">
                {#if row.isFork}<span data-testid="fork" class="text-[10px] {isHead ? 'text-neutral-300' : 'text-neutral-400'}" title="branch">⑂</span>{/if}
                <span class="truncate text-xs font-medium">{excerpt(row.node)}</span>
              </span>
              <span class="mt-0.5 flex items-center gap-2 text-[10px] {isHead ? 'text-neutral-300' : 'text-neutral-400'}">
                <span>{row.node.intent_kind}</span>
                <span>{time(row.node.created_at)}</span>
                {#if isHead && row.node.id === studio.lastEditNode}
                  {@const kept = keptLabel()}
                  {#if kept !== null}<span data-testid="diff-mark">{kept}</span>{/if}
                {/if}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ol>
  </div>
</aside>
