<script lang="ts">
  import { DEVICE_ORDER } from '@makeanything/dsl';
  import type { Device } from '@makeanything/dsl';
  import { Studio } from '$lib/client/studio.svelte';
  import Canvas from '$lib/components/Canvas.svelte';
  import HistoryRail from '$lib/components/HistoryRail.svelte';
  import PromptBox from '$lib/components/PromptBox.svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  // The store is seeded once from the server load, then owns all state — capturing
  // the initial `data` is exactly the intent.
  // svelte-ignore state_referenced_locally
  const studio = new Studio(data);

  const deviceLabels: Record<Device, string> = { mobile: 'Mobile', tablet: 'Tablet', desktop: 'Desktop' };
</script>

<div class="flex h-screen flex-col bg-white text-neutral-900">
  <header class="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-2.5">
    <h1 class="text-sm font-semibold tracking-tight">make-anything <span class="font-normal text-neutral-400">studio</span></h1>

    <div class="flex items-center gap-3">
      <!-- Device switcher -->
      <div class="flex rounded-lg bg-neutral-100 p-0.5" role="group" aria-label="Device">
        {#each DEVICE_ORDER as device (device)}
          <button
            onclick={() => studio.setDevice(device)}
            data-testid="device-{device}"
            aria-pressed={studio.device === device}
            class="rounded-md px-3 py-1 text-xs font-medium transition-colors {studio.device === device
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-500 hover:text-neutral-800'}"
          >
            {deviceLabels[device]}
          </button>
        {/each}
      </div>

      <!-- Mode toggle: B&W active, FULL-DESIGN gated to §15 -->
      <div class="flex rounded-lg bg-neutral-100 p-0.5" role="group" aria-label="Render mode">
        <button data-testid="mode-bw" aria-pressed="true" class="rounded-md bg-white px-3 py-1 text-xs font-medium text-neutral-900 shadow-sm">
          B&amp;W
        </button>
        <button
          disabled
          data-testid="mode-full"
          title="Themed rendering is coming soon"
          class="cursor-not-allowed rounded-md px-3 py-1 text-xs font-medium text-neutral-400"
        >
          Full design <span class="ml-1 rounded bg-neutral-200 px-1 py-px text-[9px] uppercase tracking-wide">soon</span>
        </button>
      </div>
    </div>
  </header>

  <div class="flex min-h-0 flex-1">
    <HistoryRail {studio} />

    <div class="flex min-w-0 flex-1 flex-col">
      <div class="flex h-8 shrink-0 items-center border-b border-neutral-200 px-4 text-xs text-neutral-500" data-testid="breadcrumb">
        {#if studio.selection !== null}
          <span class="font-mono text-neutral-700">{studio.selection.breadcrumb}</span>
        {:else}
          <span class="text-neutral-400">Click any element to select it</span>
        {/if}
      </div>

      <Canvas {studio} />
      <PromptBox {studio} />
    </div>
  </div>
</div>
