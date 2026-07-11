<script lang="ts">
  import { onMount } from 'svelte';
  import { DEVICES } from '@makeanything/dsl';
  import type { MakeAnythingElement } from '@makeanything/element';
  import type { Studio } from '$lib/client/studio.svelte';

  let { studio }: { studio: Studio } = $props();

  let el = $state<MakeAnythingElement | null>(null);
  let ready = $state(false);
  let viewport = $state(0);

  const frameWidth = $derived(DEVICES[studio.device]);
  // Scale the device artboard down to fit the canvas; never upscale. `zoom`
  // reflows (unlike transform), so the scaled frame keeps its true height.
  const scale = $derived(viewport > 0 ? Math.min(1, (viewport - 64) / frameWidth) : 1);

  onMount(async () => {
    await import('@makeanything/element'); // registers <make-anything> client-side only
    ready = true;
  });

  // The custom event carries dashes, so bind the listener imperatively.
  $effect(() => {
    if (el === null) return;
    const handler = (event: Event): void => studio.select((event as CustomEvent<{ nodeId: string }>).detail.nodeId);
    el.addEventListener('ma-node-click', handler);
    return () => el?.removeEventListener('ma-node-click', handler);
  });

  // One deterministic sync — device, mode, doc, then the outline onto the freshly
  // rendered shadow tree.
  $effect(() => {
    const doc = studio.doc;
    const device = studio.device;
    const mode = studio.mode;
    const selected = studio.selection?.nodeId ?? null;
    if (!ready || el === null) return;
    if (el.getAttribute('device') !== device) el.device = device;
    if (el.getAttribute('mode') !== mode) el.mode = mode;
    el.doc = doc;
    outline(el, selected);
  });

  function outline(host: MakeAnythingElement, nodeId: string | null): void {
    const root = host.shadowRoot;
    if (root === null) return;
    for (const prev of root.querySelectorAll<HTMLElement>('[data-ma-outline]')) {
      prev.style.outline = '';
      prev.style.outlineOffset = '';
      prev.removeAttribute('data-ma-outline');
    }
    if (nodeId === null) return;
    const escaped = typeof CSS !== 'undefined' && 'escape' in CSS ? CSS.escape(nodeId) : nodeId;
    const target = root.querySelector<HTMLElement>(`[data-ma-id="${escaped}"]`);
    if (target !== null) {
      target.style.outline = '2px solid var(--ma-accent)';
      target.style.outlineOffset = '2px';
      target.setAttribute('data-ma-outline', '');
    }
  }
</script>

<div class="relative flex-1 overflow-auto bg-neutral-100" bind:clientWidth={viewport}>
  <div class="flex min-h-full items-start justify-center p-8">
    <div
      class="origin-top bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12),0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-neutral-200"
      style="width: {frameWidth}px; zoom: {scale};"
      data-testid="artboard"
    >
      {#if studio.doc === null}
        <div class="flex h-64 items-center justify-center px-8 text-center text-sm text-neutral-400">
          Describe a layout below to generate your first page.
        </div>
      {/if}
      <!-- svelte-ignore element_invalid_self_closing_tag -->
      <make-anything bind:this={el}></make-anything>
    </div>
  </div>
</div>
