<script lang="ts" module>
  export type MenuAction =
    "open" | "rename" | "download" | "locate" | "share" | "delete";
</script>

<script lang="ts">
  import DownloadSimpleIcon from "phosphor-svelte/lib/DownloadSimpleIcon";
  import FolderOpenIcon from "phosphor-svelte/lib/FolderOpenIcon";
  import ArrowSquareOutIcon from "phosphor-svelte/lib/ArrowSquareOutIcon";
  import PencilSimpleIcon from "phosphor-svelte/lib/PencilSimpleIcon";
  import TrashIcon from "phosphor-svelte/lib/TrashIcon";
  import ShareFatIcon from "phosphor-svelte/lib/ShareFatIcon";
  import { onMount } from "svelte";

  let {
    x,
    y,
    actions,
    onaction,
    onclose,
  }: {
    x: number;
    y: number;
    actions: MenuAction[];
    onaction: (a: MenuAction) => void;
    onclose: () => void;
  } = $props();

  const looks = {
    open: { label: "Open", icon: ArrowSquareOutIcon },
    download: { label: "Download", icon: DownloadSimpleIcon },
    rename: { label: "Rename", icon: PencilSimpleIcon },
    locate: { label: "Show in folder", icon: FolderOpenIcon },
    share: { label: "Share link", icon: ShareFatIcon },
    delete: { label: "Delete", icon: TrashIcon },
  };

  let el: HTMLElement;
  let left = $state(-999);
  let top = $state(-999);
  onMount(() => {
    // Keep the menu inside the window.
    left = Math.max(8, Math.min(x, innerWidth - el.offsetWidth - 8));
    top = Math.max(8, Math.min(y, innerHeight - el.offsetHeight - 8));
    el.querySelector("button")?.focus();
  });

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape") onclose();
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const buttons = [...el.querySelectorAll("button")];
    buttons
      .at(
        (buttons.indexOf(document.activeElement as HTMLButtonElement) + step) %
          buttons.length,
      )
      ?.focus();
  }
</script>

<svelte:window
  onclick={(e) => !el.contains(e.target as Node) && onclose()}
  {onkeydown}
  onresize={onclose}
/>

<div
  bind:this={el}
  role="menu"
  style="left: {left}px; top: {top}px"
  class="popup fixed z-30 w-48"
>
  {#each actions as a (a)}
    {@const look = looks[a]}
    <button
      type="button"
      role="menuitem"
      class="popup-item {a === 'delete' ? 'text-danger' : ''}"
      onclick={() => onaction(a)}
    >
      <look.icon size={18} />
      {look.label}
    </button>
  {/each}
</div>
