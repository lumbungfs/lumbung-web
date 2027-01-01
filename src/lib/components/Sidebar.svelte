<script lang="ts">
  import { folderUrl, label } from "#lib/data.ts";
  import { formatSize } from "#lib/format.ts";
  import type { Collection, Storage } from "#lib/types.ts";
  import { findUpdate } from "#lib/update.ts";
  import ClockCounterClockwiseIcon from "phosphor-svelte/lib/ClockCounterClockwiseIcon";
  import FileTextIcon from "phosphor-svelte/lib/FileTextIcon";
  import FilmStripIcon from "phosphor-svelte/lib/FilmStripIcon";
  import HardDriveIcon from "phosphor-svelte/lib/HardDriveIcon";
  import ImageIcon from "phosphor-svelte/lib/ImageIcon";
  import MusicNotesIcon from "phosphor-svelte/lib/MusicNotesIcon";
  import MoonIcon from "phosphor-svelte/lib/MoonIcon";
  import SignOutIcon from "phosphor-svelte/lib/SignOutIcon";
  import SunIcon from "phosphor-svelte/lib/SunIcon";
  import ShareFatIcon from "phosphor-svelte/lib/ShareFatIcon";
  import Logo from "./Logo.svelte";

  let {
    storages,
    version,
    folder,
    collection,
    onlogout,
  }: {
    storages: Storage[];
    /** Of the API. */
    version?: string;
    folder: string;
    collection: Collection | null;
    onlogout: () => void;
  } = $props();

  const collections: {
    id: Collection;
    label: string;
    icon: typeof ImageIcon;
  }[] = [
    { id: "recent", label: "Recent", icon: ClockCounterClockwiseIcon },
    { id: "image", label: "Photos", icon: ImageIcon },
    { id: "video", label: "Videos", icon: FilmStripIcon },
    { id: "audio", label: "Music", icon: MusicNotesIcon },
    { id: "document", label: "Documents", icon: FileTextIcon },
  ];
  let update = $state<string | null>(null);
  $effect(() => {
    if (version) findUpdate(version).then((found) => (update = found));
  });

  // Follows the system until the button is used.
  let dark = $state(
    (localStorage.theme ??
      (matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light")) === "dark",
  );
  function toggleTheme() {
    dark = !dark;
    document.documentElement.dataset.theme = localStorage.theme = dark
      ? "dark"
      : "light";
  }

  const link = (current: boolean) =>
    `flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[14px] ${current ? "bg-ink/7 font-semibold" : "text-ink/80 hover:bg-ink/4"}`;
</script>

<div class="flex h-full flex-col px-3 pt-5 pb-3">
  <a href="/folders" class="self-start rounded-md px-2"><Logo /></a>

  <nav
    aria-label="Main"
    class="mt-6 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto"
  >
    <ul class="flex flex-col gap-0.5">
      {#each collections as c (c.id)}
        {@const current = collection === c.id}
        <li>
          <a
            href="/folders?show={c.id}"
            class={link(current)}
            aria-current={current ? "page" : undefined}
          >
            <c.icon size={18} weight={current ? "fill" : "regular"} />
            {c.label}
          </a>
        </li>
      {/each}
      <a href="/shares" class={link(false)}>
        <ShareFatIcon size="18" /> Share Links
      </a>
    </ul>

    <div>
      <h2 class="px-2.5 pb-1.5 text-[13px] text-mute">Storage</h2>
      <ul class="flex flex-col gap-0.5">
        {#each storages as s (s.name)}
          {@const current = folder.split("/")[0] === s.name}
          <li>
            <a
              href={folderUrl(s.name)}
              class="{link(current)} items-start"
              aria-current={current ? "page" : undefined}
            >
              <HardDriveIcon
                size={18}
                weight={current ? "fill" : "regular"}
                class="mt-0.5 shrink-0"
              />
              <span class="min-w-0 flex-1">
                <span class="block truncate">{label(s.name)}</span>
                {#if s.total}
                  {@const percent = Math.round((s.used / s.total) * 100)}
                  <span
                    class="mt-1.5 block h-1 overflow-hidden rounded-full bg-ink/10"
                  >
                    <span
                      class="block h-full rounded-full {percent >= 90
                        ? 'bg-danger'
                        : 'bg-ink'}"
                      style="width: {percent}%"
                    ></span>
                  </span>
                  <span class="mt-1 block text-[12.5px] font-normal text-mute">
                    {formatSize(s.total - s.used)} free of {formatSize(s.total)}
                  </span>
                {/if}
              </span>
            </a>
          </li>
        {/each}
      </ul>
    </div>
  </nav>

  <button type="button" class="{link(false)} mt-3" onclick={toggleTheme}>
    {#if dark}<SunIcon size={18} /> Light mode{:else}<MoonIcon size={18} /> Dark mode{/if}
  </button>
  <button type="button" class={link(false)} onclick={onlogout}>
    <SignOutIcon size={18} /> Log out
  </button>
  {#if version}
    <p class="px-2.5 pt-2 text-[12.5px] text-mute">
      Lumbung {version}
      {#if update}
        <a
          href="https://lumbungfs.rynds.my.id/docs/install#update-to-a-new-version"
          target="_blank"
          rel="noreferrer"
          class="block rounded text-accent underline underline-offset-3"
        >
          Update available: {update}
        </a>
      {/if}
    </p>
  {/if}
</div>
