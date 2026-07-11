<script lang="ts">
  import type { EventInput, Studio } from '$lib/client/studio.svelte';

  let { studio }: { studio: Studio } = $props();

  let text = $state('');
  let trace: EventInput[] = []; // the keystroke sidecar for the node this prompt produces

  const streaming = $derived(studio.status === 'streaming');
  const editing = $derived(studio.head !== null);

  function onInput(): void {
    trace.push({ kind: 'keystroke', payload: text });
  }

  function onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void submit();
    }
  }

  async function submit(): Promise<void> {
    const intent = text.trim();
    if (intent.length === 0 || streaming) return;
    trace.push({ kind: 'submit', payload: intent });
    const events = trace;
    trace = [];
    text = '';
    await studio.generate(intent, events);
  }
</script>

<div class="border-t border-neutral-200 bg-white px-4 py-3">
  {#if studio.error !== null}
    <p class="mb-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700" data-testid="error">
      Generation failed: {studio.error}
    </p>
  {/if}
  <div class="flex items-end gap-3">
    <textarea
      bind:value={text}
      oninput={onInput}
      onkeydown={onKeydown}
      disabled={streaming}
      rows="2"
      data-testid="prompt-input"
      placeholder={editing ? 'Describe an edit… (⌘↵)' : 'Describe a page to generate… (⌘↵)'}
      class="min-h-[2.75rem] flex-1 resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-900 outline-none focus:border-neutral-500 disabled:opacity-50"
    ></textarea>
    <button
      onclick={submit}
      disabled={streaming || text.trim().length === 0}
      data-testid="generate"
      class="h-11 shrink-0 rounded-lg bg-neutral-900 px-4 text-sm font-medium text-white transition-opacity disabled:opacity-40"
    >
      {#if streaming}Generating…{:else if editing}Edit{:else}Generate{/if}
    </button>
  </div>
</div>
