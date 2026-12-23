<script lang="ts">
  import type { FileKind, Sort, View } from '#lib/types.ts';
  import ArrowClockwiseIcon from 'phosphor-svelte/lib/ArrowClockwiseIcon';
  import CaretRightIcon from 'phosphor-svelte/lib/CaretRightIcon';
  import ListIcon from 'phosphor-svelte/lib/ListIcon';
  import MagnifyingGlassIcon from 'phosphor-svelte/lib/MagnifyingGlassIcon';
  import ListBulletsIcon from 'phosphor-svelte/lib/ListBulletsIcon';
  import SquaresFourIcon from 'phosphor-svelte/lib/SquaresFourIcon';
  import XIcon from 'phosphor-svelte/lib/XIcon';
  import Dropdown from './Dropdown.svelte';
  import NewMenu from './NewMenu.svelte';

  let { title, summary, crumbs, search = $bindable(), type, sort, view, canAdd, canFilter, onmenu, onnavigate, ontype, onsort, onview, onrefresh, onupload, onnewfolder }: {
    title: string;
    summary: string;
    /** Path to the open folder, itself last. Empty outside a folder. */
    crumbs: { id: string; name: string }[];
    search: string;
    type: FileKind | '';
    sort: Sort;
    view: View;
    canAdd: boolean;
    /** Off where the page itself is already one type, like Photos. */
    canFilter: boolean;
    onmenu: () => void;
    onnavigate: (id: string) => void;
    ontype: (t: FileKind | '') => void;
    onsort: (s: Sort) => void;
    onview: (v: View) => void;
    onrefresh: () => void;
    onupload: (files: File[]) => void;
    onnewfolder: () => void;
  } = $props();

  let searchBox: HTMLInputElement;

  const types: { value: FileKind | ''; label: string }[] = [
    { value: '', label: 'All types' },
    { value: 'folder', label: 'Folders' },
    { value: 'image', label: 'Photos' },
    { value: 'video', label: 'Videos' },
    { value: 'audio', label: 'Music' },
    { value: 'document', label: 'Documents' },
    { value: 'archive', label: 'Archives' },
    { value: 'code', label: 'Code' },
  ];
  const sorts: { value: Sort; label: string }[] = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'name-asc', label: 'Name A to Z' },
    { value: 'name-desc', label: 'Name Z to A' },
    { value: 'size', label: 'Largest first' },
  ];
  const views = [
    { value: 'grid', label: 'Grid', icon: SquaresFourIcon },
    { value: 'list', label: 'List', icon: ListBulletsIcon },
  ] as const;
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key !== '/' || (e.target as Element).closest('input, textarea, dialog')) return;
    e.preventDefault();
    searchBox.focus();
  }}
/>

<header class="px-4 pt-3 sm:px-7 sm:pt-4">
  <div class="flex items-center gap-2">
    <button type="button" aria-label="Open menu" class="btn-icon -ml-1.5 md:hidden" onclick={onmenu}><ListIcon size={20} /></button>
    <label class="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg bg-wash px-3 text-mute focus-within:outline-2 focus-within:outline-accent sm:max-w-md">
      <MagnifyingGlassIcon size={17} class="shrink-0" />
      <input
        bind:this={searchBox}
        type="search"
        aria-label="Search files and folders"
        placeholder="Search all files"
        bind:value={search}
        class="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-mute [&::-webkit-search-cancel-button]:hidden"
      />
      {#if search}
        <button type="button" aria-label="Clear search" class="rounded hover:text-ink" onclick={() => (search = '')}><XIcon size={15} /></button>
      {:else}
        <kbd class="font-sans text-[13px] max-sm:hidden">/</kbd>
      {/if}
    </label>
    <span class="flex-1 max-sm:hidden"></span>
    {#if canAdd}<NewMenu {onupload} {onnewfolder} />{/if}
  </div>

  <div class="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pb-4 sm:mt-7">
    <div class="min-w-0">
      {#if crumbs.length > 1}
        <nav aria-label="Breadcrumb" class="mb-1">
          <ol class="flex flex-wrap items-center gap-x-1 text-[13.5px] text-mute">
            {#each crumbs.slice(0, -1) as c, i (c.id)}
              <li class="flex items-center gap-1">
                {#if i}<CaretRightIcon size={12} aria-hidden="true" />{/if}
                <button type="button" class="rounded hover:text-ink hover:underline" onclick={() => onnavigate(c.id)}>{c.name}</button>
              </li>
            {/each}
          </ol>
        </nav>
      {/if}
      <h1 class="truncate text-[24px] leading-8 font-semibold tracking-[-0.02em]">{title}</h1>
      <p class="mt-0.5 text-[13.5px] text-mute">{summary}</p>
    </div>

    <div class="flex items-center gap-0.5 max-sm:-ml-2.5 max-sm:w-full">
      {#if canFilter}<Dropdown label="Filter by type" options={types} value={type} onchange={ontype} />{/if}
      <Dropdown label="Sort" options={sorts} value={sort} onchange={onsort} />
      <button type="button" aria-label="Refresh" title="Refresh" class="btn-icon max-sm:ml-auto sm:ml-1.5" onclick={onrefresh}><ArrowClockwiseIcon size={18} /></button>
      <div role="group" aria-label="View" class="flex">
        {#each views as v (v.value)}
          <button type="button" aria-label={v.label} aria-pressed={view === v.value} class="btn-icon {view === v.value ? 'bg-hover text-ink' : ''}" onclick={() => onview(v.value)}>
            <v.icon size={18} />
          </button>
        {/each}
      </div>
    </div>
  </div>
</header>
