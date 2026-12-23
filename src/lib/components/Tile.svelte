<script lang="ts">
  import { tileUrl } from '#lib/data.ts';
  import type { FileItem } from '#lib/types.ts';
  import PlayIcon from 'phosphor-svelte/lib/PlayIcon';
  import FileIcon from './FileIcon.svelte';

  // The picture itself for photos and videos, the type icon for everything else.
  let { item }: { item: FileItem } = $props();
  const url = $derived(tileUrl(item));
  let failed = $state<string | null>(null);
</script>

{#if url && failed !== url}
  <img src={url} alt="" loading="lazy" decoding="async" class="size-full object-cover" onerror={() => (failed = url)} />
  {#if item.kind === 'video'}
    <span class="absolute bottom-2 left-2 grid size-6 place-items-center rounded-full bg-black/65 text-white"><PlayIcon size={12} weight="fill" /></span>
  {/if}
{:else}
  <FileIcon kind={item.kind} name={item.name} size={48} />
{/if}
