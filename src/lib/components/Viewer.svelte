<script lang="ts">
  import { downloadUrl, extOf, viewUrl } from '#lib/data.ts';
  import type { FileItem } from '#lib/types.ts';
  import CaretLeftIcon from 'phosphor-svelte/lib/CaretLeftIcon';
  import CaretRightIcon from 'phosphor-svelte/lib/CaretRightIcon';
  import DownloadSimpleIcon from 'phosphor-svelte/lib/DownloadSimpleIcon';
  import XIcon from 'phosphor-svelte/lib/XIcon';
  import { onMount } from 'svelte';

  let { item, items, onchange, onclose }: {
    item: FileItem;
    /** Files to step through with the arrows. */
    items: FileItem[];
    onchange: (f: FileItem) => void;
    onclose: () => void;
  } = $props();

  let el: HTMLDialogElement;
  let broken = $state('');
  onMount(() => el.showModal());

  const i = $derived(items.findIndex((f) => f.id === item.id));
  const url = $derived(viewUrl(item));
  const go = (step: number) => items[i + step] && onchange(items[i + step]!);
  const bar = 'grid size-10 shrink-0 place-items-center rounded-lg text-white/80 hover:bg-white/12 hover:text-white disabled:invisible';
</script>

<dialog
  bind:this={el}
  aria-label={item.name}
  class="m-0 h-dvh max-h-none w-screen max-w-none bg-[#161616] text-white"
  {onclose}
  onkeydown={(e) => {
    if ((e.target as Element).closest('video, audio')) return; // arrows seek there
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  }}
>
  <div class="flex h-full flex-col">
    <div class="flex h-14 shrink-0 items-center gap-1 pr-2 pl-4">
      <p class="min-w-0 flex-1 truncate text-[14px] font-medium">{item.name}</p>
      <a href={downloadUrl(item.id)} download={item.name} aria-label="Download" class={bar}><DownloadSimpleIcon size={20} /></a>
      <button type="button" aria-label="Close" class={bar} onclick={() => el.close()}><XIcon size={20} /></button>
    </div>
    <div class="flex min-h-0 flex-1 items-center gap-1 px-2 pb-4">
      <button type="button" aria-label="Previous" class={bar} disabled={i <= 0} onclick={() => go(-1)}><CaretLeftIcon size={22} /></button>
      <div class="grid h-full min-w-0 flex-1 place-items-center">
        {#key item.id}
          {#if broken === item.id}
            <p role="alert" class="text-center text-[15px] text-white/80">Could not play or show this file here. You can still download it.</p>
          {:else if item.kind === 'image'}
            <img src={url} alt={item.name} onerror={() => (broken = item.id)} class="max-h-full max-w-full object-contain" style="max-height: calc(100dvh - 5.500rem)" />
          {:else if item.kind === 'video'}
            <!-- svelte-ignore a11y_media_has_caption -->
            <video src={url} onerror={() => (broken = item.id)} controls autoplay class="max-w-full rounded-lg" style="max-height: calc(100dvh - 5.500rem)"></video>
          {:else if item.kind === 'audio'}
            <audio src={url} onerror={() => (broken = item.id)} controls autoplay class="w-full max-w-lg"></audio>
          {:else}
            <iframe src={url} title={item.name} class="h-full w-full max-w-5xl rounded-lg bg-white scheme-light" sandbox={extOf(item.name) === 'pdf' ? undefined : ''}></iframe>
          {/if}
        {/key}
      </div>
      <button type="button" aria-label="Next" class={bar} disabled={i < 0 || i >= items.length - 1} onclick={() => go(1)}><CaretRightIcon size={22} /></button>
    </div>
  </div>
</dialog>
