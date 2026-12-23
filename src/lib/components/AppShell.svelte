<script lang="ts">
  import type { Snippet } from 'svelte';

  let { sidebar, children, ondropfiles, menuOpen = $bindable() }: {
    sidebar: Snippet;
    children: Snippet;
    ondropfiles: (files: File[]) => void;
    /** Sidebar drawer on small screens. */
    menuOpen: boolean;
  } = $props();
  let dragging = $state(false);
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (menuOpen = false)} />

<div class="flex h-dvh">
  {#if menuOpen}
    <button type="button" aria-label="Close menu" class="fixed inset-0 z-30 bg-black/30 md:hidden" onclick={() => (menuOpen = false)}></button>
  {/if}
  <aside class="w-60 shrink-0 max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 max-md:w-68 max-md:bg-page max-md:shadow-xl {menuOpen ? '' : 'max-md:hidden'}">
    {@render sidebar()}
  </aside>

  <main
    class="relative flex min-w-0 flex-1 flex-col bg-surface md:my-2 md:mr-2 md:rounded-2xl md:border md:border-line"
    ondragover={(e) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragging = true;
    }}
    ondragleave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && (dragging = false)}
    ondrop={(e) => {
      e.preventDefault();
      dragging = false;
      // A dropped folder shows up as one unreadable file; "Upload folder" handles those.
      const files = [...(e.dataTransfer?.items ?? [])].filter((i) => i.webkitGetAsEntry()?.isFile).map((i) => i.getAsFile()!);
      if (files.length) ondropfiles(files);
    }}
  >
    {@render children()}
    {#if dragging}
      <div class="pointer-events-none absolute inset-2 z-20 grid place-items-center rounded-xl border-2 border-dashed border-accent bg-pick/90 text-[16px] font-semibold text-accent">
        Drop to upload here
      </div>
    {/if}
  </main>
</div>
