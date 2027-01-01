<script lang="ts">
  import { browser } from "$app/env";
  import { afterNavigate, goto, refreshAll } from "$app/navigation";
  import { page } from "$app/state";
  import { tick } from "svelte";
  import AppShell from "#lib/components/AppShell.svelte";
  import ContextMenu, {
    type MenuAction,
  } from "#lib/components/ContextMenu.svelte";
  import Dialog from "#lib/components/Dialog.svelte";
  import FileGrid from "#lib/components/FileGrid.svelte";
  import FileList from "#lib/components/FileList.svelte";
  import Header from "#lib/components/Header.svelte";
  import { APP_NAME } from "#lib/components/Logo.svelte";
  import Sidebar from "#lib/components/Sidebar.svelte";
  import Viewer from "#lib/components/Viewer.svelte";
  import {
    addFolder,
    ApiError,
    breadcrumb,
    canView,
    deleteFile,
    downloadUrl,
    folderUrl,
    isDown,
    listFiles,
    listStorages,
    logout,
    PAGE_SIZE,
    parentOf,
    pause,
    renameFile,
    rescan,
    uploadFile,
    validName,
  } from "#lib/data.ts";
  import type { FileItem, FileKind, Sort, View } from "#lib/types.ts";
  import XIcon from "phosphor-svelte/lib/XIcon";
  import ShareDialog from "#lib/components/ShareDialog.svelte";

  let { data } = $props();
  const query = $derived(data.query);
  /** Open folder, where new and dropped files go. Empty on lists from every storage. */
  const folder = $derived(query.folder);
  const q = $derived(query.q);
  const { type, sort } = $derived(query);

  // load() brings the first page; more() and reload() replace these until the next navigation.
  let list = $derived(data.list);
  let storages = $derived(data.storages);
  const items = $derived(list.items);

  // Sort and view are preferences, not part of the URL.
  let view = $state<View>(
    browser && localStorage.getItem("view") === "list" ? "list" : "grid",
  );
  $effect(() => localStorage.setItem("view", view));
  function setSort(s: Sort) {
    localStorage.setItem("sort", s);
    refreshAll();
  }
  function setType(t: FileKind | "") {
    const url = new URL(page.url.href);
    t ? url.searchParams.set("type", t) : url.searchParams.delete("type");
    goto(url, { replace: true, reset: false });
  }

  const crumbs = $derived(q ? [] : breadcrumb(folder));
  const collectionTitles = {
    recent: "Recent",
    image: "Photos",
    video: "Videos",
    audio: "Music",
    document: "Documents",
  };
  const title = $derived(
    q
      ? `Results for "${q}"`
      : query.collection
        ? collectionTitles[query.collection]
        : (crumbs.at(-1)?.name ?? "Storage"),
  );
  const plural = (n: number, word: string) =>
    `${n.toLocaleString("en")} ${word}${n === 1 ? "" : "s"}`;
  const summary = $derived.by(() => {
    const files = list.total - list.folders;
    return [
      list.folders && plural(list.folders, "folder"),
      (files || !list.folders) && plural(files, "file"),
    ]
      .filter(Boolean)
      .join(", ");
  });

  let scroller: HTMLElement;
  let moreFailed = $state(false);
  let loadingMore = false;
  let version = 0; // changes when `list` is replaced, so a late page is dropped
  $effect(() => {
    data;
    version++;
    moreFailed = false;
    scroller.scrollTop = 0;
  });

  async function more() {
    if (loadingMore || items.length >= list.total) return;
    const started = version;
    loadingMore = true;
    moreFailed = false;
    try {
      const next = await listFiles(query, items.length);
      if (started !== version) return;
      // Files added or deleted elsewhere shift the pages, so skip what is already here.
      const have = new Set(items.map((f) => f.id));
      const fresh = next.items.filter((f) => !have.has(f.id));
      list = {
        ...next,
        items: [...items, ...fresh],
        total: fresh.length ? next.total : items.length,
      };
    } catch (e) {
      if (started !== version) return;
      if (e instanceof ApiError && e.status === 401) goto("/login");
      else moreFailed = true;
    } finally {
      loadingMore = false;
    }
  }

  /** Same place, same number of files: nothing jumps after a change. */
  async function reload() {
    const from = data;
    const [l, s] = await Promise.all([
      listFiles(query, 0, Math.max(PAGE_SIZE, items.length)),
      listStorages(),
    ]);
    if (from !== data) return;
    version++;
    list = l;
    storages = s.storages;
  }

  let refreshing = false;
  async function refresh() {
    if (refreshing) return;
    refreshing = true;
    if (!unsent.length) clearNotice(); // failed uploads keep their "Try again"
    try {
      await rescan();
      // Folders come from the disk, the other lists from the index.
      // ponytail: a scan that takes longer than this shows up at the next refresh.
      if (q || query.collection) await pause(1000);
      await reload();
    } catch (e) {
      failed(e, "Could not refresh");
    } finally {
      refreshing = false;
    }
  }

  /** Back on this tab: files may have been changed from a phone or another computer. */
  function onvisibilitychange() {
    if (document.visibilityState === "visible" && !loadingMore)
      reload().catch(() => {});
  }

  /** Loads the next page shortly before the end of the list scrolls into view. */
  function whenNear(el: HTMLElement) {
    const seen = new IntersectionObserver(
      ([entry]) => entry!.isIntersecting && more(),
      { root: scroller, rootMargin: "600px" },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }

  let selectedId = $state<string | null>(null);
  let menu = $state<{ item: FileItem; x: number; y: number } | null>(null);
  let viewing = $state<FileItem | null>(null);
  let sharing = $state<FileItem | null>(null);
  let notice = $state("");
  let menuOpen = $state(false);
  let dialog: Dialog;

  // Search box → ?q= (debounced).
  let search = $state(page.url.searchParams.get("q") ?? "");
  $effect(() => {
    const v = search.trim();
    if (v === q) return;
    const t = setTimeout(() => {
      const url = new URL(page.url.href);
      v ? url.searchParams.set("q", v) : url.searchParams.delete("q");
      goto(url, { replace: true, reset: false });
    }, 250);
    return () => clearTimeout(t);
  });
  afterNavigate(({ from, to }) => {
    if (
      from?.url.pathname === to?.url.pathname &&
      from?.url.searchParams.get("show") === to?.url.searchParams.get("show")
    )
      return;
    // Another place: start clean.
    search = to?.url.searchParams.get("q") ?? "";
    selectedId = null;
    clearNotice();
    menuOpen = false;
  });

  function failed(e: unknown, what: string) {
    if (e instanceof ApiError && e.status === 401) goto("/login");
    else notice = `${what}: ${e instanceof Error ? e.message : e}`;
  }

  function clearNotice() {
    notice = "";
    unsent = [];
  }

  async function mutate(what: string, run: () => Promise<unknown>) {
    clearNotice();
    try {
      await run();
      await reload();
    } catch (e) {
      failed(e, what);
      if (isDown(e)) reload().catch(() => {}); // it may have worked before the answer got lost
    }
  }

  const navigate = (id: string) => goto(folderUrl(id));

  function download(f: FileItem) {
    const a = document.createElement("a");
    a.href = downloadUrl(f.id);
    a.download = f.name;
    a.click();
  }

  function open(f: FileItem) {
    if (f.kind === "folder") navigate(f.id);
    else if (canView(f)) viewing = f;
    else download(f);
  }

  const checkName = (name: string) =>
    validName(name) ? undefined : "Use a name without slashes.";

  async function rename(f: FileItem) {
    const name = await dialog.ask({
      title: "Rename",
      value: f.name,
      check: checkName,
      ok: "Rename",
    });
    if (name && name !== f.name)
      mutate(`Could not rename "${f.name}"`, () => renameFile(f.id, name));
  }

  async function newFolder() {
    const name = await dialog.ask({
      title: "New folder",
      value: "Untitled folder",
      check: checkName,
      ok: "Create",
    });
    if (name)
      mutate(`Could not create "${name}"`, () => addFolder(name, folder));
  }

  async function remove(f: FileItem) {
    const sure = await dialog.ask({
      title: `Delete "${f.name}"?`,
      message: `${f.kind === "folder" ? "Everything inside the folder is deleted too. " : ""}This cannot be undone.`,
      ok: "Delete",
      danger: true,
    });
    if (sure === null) return;
    if (selectedId === f.id) selectedId = null;
    mutate(`Could not delete "${f.name}"`, () => deleteFile(f.id));
  }

  // One file at a time; files added meanwhile join the queue.
  interface Job {
    file: File;
    folder: string;
  }
  let queue = $state<Job[]>([]);
  let current = $state<{
    name: string;
    percent: number;
    retrying: boolean;
  } | null>(null);
  /** Failed uploads, for the "Try again" button in the notice. */
  let unsent = $state<Job[]>([]);

  function upload(files: File[]) {
    if (!files.length) return;
    if (!folder)
      return void (notice = "Open a folder first, then drop the files there.");
    send(files.map((file) => ({ file, folder })));
  }

  async function send(jobs: Job[]) {
    queue.push(...jobs);
    if (current) return;

    clearNotice();
    let replace: boolean | null = null; // answer for every existing file in this run
    const errors: string[] = [];
    let failedJobs: Job[] = [];
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { file, folder: into } = job;
      current = { name: file.name, percent: 0, retrying: false };
      const run = (overwrite: boolean) =>
        uploadFile(
          file,
          into,
          overwrite,
          (f, retrying) =>
            (current = {
              name: file.name,
              percent: Math.floor(f * 100),
              retrying,
            }),
        );
      try {
        try {
          await run(replace === true);
        } catch (e) {
          if (!(e instanceof ApiError && e.status === 409)) throw e;
          replace ??=
            (await dialog.ask({
              title: `"${file.name}" already exists`,
              message:
                "Replace it and any other files in this upload that already exist?",
              ok: "Replace",
              cancel: "Skip",
            })) !== null;
          if (replace) await run(true);
        }
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          queue = [];
          current = null;
          return failed(e, "Upload");
        }
        errors.push(`${file.name} (${e instanceof Error ? e.message : e})`);
        failedJobs.push(job);
        if (isDown(e) || (e instanceof ApiError && e.status === 507)) {
          // Server gone or disk full: the rest would fail the same way.
          failedJobs.push(...queue);
          queue = [];
        }
      }
    }
    current = null;
    await mutate("Could not refresh", async () => {});
    if (!errors.length) return;
    const more = failedJobs.length - Math.min(errors.length, 3);
    notice = `Not uploaded: ${errors.slice(0, 3).join(", ")}${more ? ` and ${more} more` : ""}`;
    unsent = failedJobs;
  }

  async function signOut() {
    await logout().catch(() => {});
    goto("/login");
  }

  function onMenuAction(a: MenuAction) {
    const f = menu!.item;
    menu = null;
    ({
      open,
      rename,
      download,
      delete: remove,
      locate: (f: FileItem) => navigate(parentOf(f.id)),
      share: (f: FileItem) => (sharing = f),
    })[a](f);
  }
  const actionsFor = (f: FileItem): MenuAction[] => [
    "open",
    ...(f.kind === "folder" ? [] : (["download"] as const)),
    "rename",
    ...(q || query.collection ? (["locate"] as const) : []),
    "share",
    "delete",
  ];

  async function onkeydown(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    if (
      menu ||
      viewing ||
      t.closest("input, textarea, button, a, dialog, ul[role=listbox]")
    )
      return;
    const i = items.findIndex((f) => f.id === selectedId);
    const sel = items[i];
    const grid = (t.closest("[data-grid]") ??
      document.querySelector("[data-grid]")) as HTMLElement | null;
    const cols = grid
      ? getComputedStyle(grid).gridTemplateColumns.split(" ").length
      : 1;
    const step = (
      {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: cols,
        ArrowUp: -cols,
      } as Record<string, number>
    )[e.key];
    if (step && items.length) {
      e.preventDefault();
      const next =
        items[i < 0 ? 0 : Math.min(items.length - 1, Math.max(0, i + step))]!;
      selectedId = next.id;
      await tick();
      document
        .querySelector<HTMLElement>(`[data-id="${CSS.escape(next.id)}"]`)
        ?.focus();
    } else if (e.key === "Enter" && sel) {
      e.preventDefault();
      open(sel);
    } else if (e.key === "F2" && sel) {
      e.preventDefault();
      rename(sel);
    } else if (e.key === "Delete" && sel) {
      e.preventDefault();
      remove(sel);
    } else if (e.key === "Escape") {
      selectedId = null;
    }
  }
</script>

<svelte:head><title>{title} | {APP_NAME}</title></svelte:head>

<svelte:window
  {onkeydown}
  onbeforeunload={(e) => current && e.preventDefault()}
  onclick={(e) => {
    if (!(e.target as Element).closest("[data-card], [role=menu], dialog"))
      selectedId = null;
  }}
/>

<svelte:document {onvisibilitychange} />

<AppShell ondropfiles={upload} bind:menuOpen>
  {#snippet sidebar()}
    <Sidebar
      {storages}
      version={data.version}
      {folder}
      collection={query.collection}
      onlogout={signOut}
    />
  {/snippet}

  <Header
    {title}
    {summary}
    {crumbs}
    bind:search
    {type}
    {sort}
    {view}
    canAdd={!!folder}
    canFilter={!query.collection || query.collection === "recent"}
    onmenu={() => (menuOpen = true)}
    onnavigate={navigate}
    ontype={setType}
    onsort={setSort}
    onview={(v) => (view = v)}
    onrefresh={refresh}
    onupload={upload}
    onnewfolder={newFolder}
  />

  {#if notice}
    <p
      role="alert"
      class="mx-4 mb-4 flex items-start justify-between gap-3 rounded-lg bg-notice py-2 pr-2 pl-3 text-[14px] text-danger sm:mx-7"
    >
      <span class="min-w-0 flex-1 break-words">{notice}</span>
      {#if unsent.length}<button
          type="button"
          class="shrink-0 font-semibold underline underline-offset-2"
          onclick={() => send(unsent)}
        >
          Try again
        </button>{/if}
      <button
        type="button"
        aria-label="Dismiss"
        class="grid size-6 shrink-0 place-items-center rounded hover:bg-ink/8"
        onclick={clearNotice}
      >
        <XIcon size={15} />
      </button>
    </p>
  {/if}

  <section
    bind:this={scroller}
    class="min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-24 sm:px-7"
  >
    {#if !items.length}
      <div class="grid place-items-center gap-1 py-24 text-center">
        <p class="text-[15px] font-medium">
          {q
            ? "Nothing found"
            : type
              ? "No files of this type here"
              : query.collection
                ? "Nothing here yet"
                : "This folder is empty"}
        </p>
        <p class="max-w-sm text-[14px] text-mute">
          {#if q}Check the spelling, or try part of the name.{:else if !type && folder}Drop
            files here, or use the Add button.{/if}
        </p>
      </div>
    {:else}
      {@const Files = view === "grid" ? FileGrid : FileList}
      <Files
        {items}
        {selectedId}
        showPath={!!q || !!query.collection}
        onselect={(f) => (selectedId = f.id)}
        onopen={open}
        onmenu={(item, x, y) => (menu = { item, x, y })}
      />
      {#if moreFailed}
        <p
          class="flex items-center justify-center gap-3 pt-8 text-[14px] text-mute"
        >
          Could not load more files.
          <button type="button" class="btn-plain text-ink" onclick={more}>
            Try again
          </button>
        </p>
      {:else if items.length < list.total}
        {#key items.length}<div {@attach whenNear} class="h-px"></div>{/key}
      {/if}
    {/if}
  </section>
</AppShell>

{#if menu}
  {#key menu}
    <ContextMenu
      x={menu.x}
      y={menu.y}
      actions={actionsFor(menu.item)}
      onaction={onMenuAction}
      onclose={() => (menu = null)}
    />
  {/key}
{/if}

{#if viewing}
  <Viewer
    item={viewing}
    items={items.filter(canView)}
    onchange={(f) => {
      viewing = f;
      if (items.indexOf(f) >= items.length - 5) more();
    }}
    onclose={() => (viewing = null)}
  />
{/if}

{#if sharing}
  <ShareDialog item={sharing} onclose={() => (sharing = null)} />
{/if}

<Dialog bind:this={dialog} />

{#if current}
  <div
    class="popup fixed right-4 bottom-4 z-20 w-80 px-4 py-3.5 max-sm:left-4 max-sm:w-auto"
  >
    <div class="flex justify-between gap-4 text-[14px]">
      <span class="truncate font-medium">{current.name}</span>
      <span class="shrink-0 text-mute tabular-nums">{current.percent}%</span>
    </div>
    <div
      role="progressbar"
      aria-label="Uploading {current.name}"
      aria-valuenow={current.percent}
      class="mt-2.5 h-1 overflow-hidden rounded-full bg-hover"
    >
      <div
        class="h-full rounded-full bg-accent transition-[width]"
        style="width: {current.percent}%"
      ></div>
    </div>
    {#if current.retrying}<p role="status" class="mt-2 text-[13px] text-danger">
        Connection lost. Trying again…
      </p>{/if}
    {#if queue.length}<p class="mt-2 text-[13px] text-mute">
        {queue.length} more waiting
      </p>{/if}
  </div>
{/if}
