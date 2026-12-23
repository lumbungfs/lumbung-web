<script lang="ts">
  import { label, parentOf } from '#lib/data.ts';
  import { formatDate, formatSize } from '#lib/format.ts';
  import type { FileItem } from '#lib/types.ts';
  import DotsThreeIcon from 'phosphor-svelte/lib/DotsThreeIcon';
  import FileIcon from './FileIcon.svelte';

  let { items, selectedId, showPath, onselect, onopen, onmenu }: {
    items: FileItem[];
    selectedId: string | null;
    showPath: boolean;
    onselect: (f: FileItem) => void;
    onopen: (f: FileItem) => void;
    onmenu: (f: FileItem, x: number, y: number) => void;
  } = $props();
</script>

<table aria-label="Files" class="w-full table-fixed text-left text-[14px]">
  <thead class="text-[13px] text-mute">
    <tr class="border-b border-line">
      <th class="py-2 pl-2 font-medium">Name</th>
      <th class="hidden w-36 py-2 font-medium sm:table-cell">Modified</th>
      <th class="hidden w-24 py-2 pr-4 text-right font-medium sm:table-cell">Size</th>
      <th class="w-11"><span class="sr-only">Actions</span></th>
    </tr>
  </thead>
  <tbody>
    {#each items as item, i (item.id)}
      {@const selected = item.id === selectedId}
      <tr
        data-card
        data-id={item.id}
        aria-selected={selected}
        tabindex={selected || (!selectedId && i === 0) ? 0 : -1}
        class="group cursor-default border-b border-line/70 -outline-offset-2 select-none {selected ? 'bg-pick' : 'hover:bg-wash'}"
        onclick={() => (matchMedia('(pointer: coarse)').matches ? onopen : onselect)(item)}
        onfocus={() => onselect(item)}
        ondblclick={() => onopen(item)}
        oncontextmenu={(e) => {
          e.preventDefault();
          onselect(item);
          onmenu(item, e.clientX, e.clientY);
        }}
      >
        <td class="py-1.5 pr-3 pl-2">
          <span class="flex min-w-0 items-center gap-3">
            <FileIcon kind={item.kind} name={item.name} size={32} />
            <span class="min-w-0">
              <span class="block truncate font-medium" title={item.name}>{item.name}</span>
              {#if showPath}
                <span class="block truncate text-[12.5px] text-mute">{label(parentOf(item.id))}</span>
              {:else}
                <span class="block truncate text-[12.5px] text-mute sm:hidden">{item.kind === 'folder' ? '' : `${formatSize(item.size)} · `}{formatDate(item.updatedAt)}</span>
              {/if}
            </span>
          </span>
        </td>
        <td class="hidden text-mute sm:table-cell">{formatDate(item.updatedAt)}</td>
        <td class="hidden pr-4 text-right text-mute tabular-nums sm:table-cell">{item.kind === 'folder' ? '' : formatSize(item.size)}</td>
        <td>
          <button
            type="button"
            aria-label="Actions for {item.name}"
            aria-haspopup="menu"
            class="grid size-8 place-items-center rounded-md text-mute hover:bg-ink/8 hover:text-ink"
            onclick={(e) => {
              e.stopPropagation();
              onselect(item);
              const r = e.currentTarget.getBoundingClientRect();
              onmenu(item, r.left, r.bottom + 4);
            }}
          >
            <DotsThreeIcon size={20} weight="bold" />
          </button>
        </td>
      </tr>
    {/each}
  </tbody>
</table>
