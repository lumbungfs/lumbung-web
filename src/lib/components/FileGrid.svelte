<script lang="ts">
  import { label, parentOf } from '#lib/data.ts';
  import { formatDate, formatSize } from '#lib/format.ts';
  import type { FileItem } from '#lib/types.ts';
  import DotsThreeIcon from 'phosphor-svelte/lib/DotsThreeIcon';
  import FileIcon from './FileIcon.svelte';
  import Tile from './Tile.svelte';

  let { items, selectedId, showPath, onselect, onopen, onmenu }: {
    items: FileItem[];
    selectedId: string | null;
    showPath: boolean;
    onselect: (f: FileItem) => void;
    onopen: (f: FileItem) => void;
    onmenu: (f: FileItem, x: number, y: number) => void;
  } = $props();

  const folders = $derived(items.filter((f) => f.kind === 'folder'));
  const files = $derived(items.filter((f) => f.kind !== 'folder'));
  const tabindex = (f: FileItem) => (f.id === selectedId || (!selectedId && f === items[0]) ? 0 : -1);
</script>

{#snippet card(item: FileItem, look: string, content: import('svelte').Snippet<[FileItem]>)}
  <div
    data-card
    data-id={item.id}
    role="option"
    aria-selected={item.id === selectedId}
    tabindex={tabindex(item)}
    class="group relative cursor-default select-none {look}"
    onclick={() => (matchMedia('(pointer: coarse)').matches ? onopen : onselect)(item)}
    onfocus={() => onselect(item)}
    ondblclick={() => onopen(item)}
    oncontextmenu={(e) => {
      e.preventDefault();
      onselect(item);
      onmenu(item, e.clientX, e.clientY);
    }}
    onkeydown={(e) => {
      if (e.key !== ' ' || e.target !== e.currentTarget) return; // let the inner button get its Space
      e.preventDefault();
      onopen(item);
    }}
  >
    {@render content(item)}
  </div>
{/snippet}

{#snippet menuButton(item: FileItem)}
  <button
    type="button"
    aria-label="Actions for {item.name}"
    aria-haspopup="menu"
    class="grid size-7 shrink-0 place-items-center rounded-md text-mute group-hover:opacity-100 hover:bg-ink/8 hover:text-ink focus-visible:opacity-100 pointer-fine:opacity-0 {item.id === selectedId ? 'opacity-100!' : ''}"
    onclick={(e) => {
      e.stopPropagation();
      onselect(item);
      const r = e.currentTarget.getBoundingClientRect();
      onmenu(item, r.left, r.bottom + 4);
    }}
  >
    <DotsThreeIcon size={20} weight="bold" />
  </button>
{/snippet}

{#snippet folder(item: FileItem)}
  <FileIcon kind="folder" size={32} />
  <span class="min-w-0 flex-1">
    <span class="block truncate text-[14px] font-medium" title={item.name}>{item.name}</span>
    {#if showPath}<span class="block truncate text-[12.5px] text-mute">{label(parentOf(item.id))}</span>{/if}
  </span>
  {@render menuButton(item)}
{/snippet}

{#snippet file(item: FileItem)}
  <div class="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-lg bg-wash"><Tile {item} /></div>
  <div class="flex items-start gap-1 pt-2 pl-1">
    <span class="min-w-0 flex-1">
      <span class="block truncate text-[14px] font-medium" title={item.name}>{item.name}</span>
      <span class="block truncate text-[12.5px] text-mute">{showPath ? label(parentOf(item.id)) : `${formatSize(item.size)} · ${formatDate(item.updatedAt)}`}</span>
    </span>
    {@render menuButton(item)}
  </div>
{/snippet}

<div role="listbox" aria-label="Files" class="flex flex-col gap-7">
  {#if folders.length}
    <div data-grid class="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(210px,1fr))]">
      {#each folders as item (item.id)}
        {@render card(item, `flex items-center gap-2.5 rounded-xl border py-2.5 pr-2 pl-3 ${item.id === selectedId ? 'border-accent bg-pick' : 'border-line hover:bg-wash'}`, folder)}
      {/each}
    </div>
  {/if}
  {#if files.length}
    <div data-grid class="-mx-1.5 grid grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
      {#each files as item (item.id)}
        {@render card(item, `rounded-xl p-1.5 ${item.id === selectedId ? 'bg-pick' : 'hover:bg-wash'}`, file)}
      {/each}
    </div>
  {/if}
</div>
