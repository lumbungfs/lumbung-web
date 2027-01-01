<script lang="ts">
  import Dialog from "#lib/components/Dialog.svelte";
  import { APP_NAME } from "#lib/components/Logo.svelte";
  import { ApiError, deleteShare, type Share } from "#lib/data.ts";
  import { formatDate } from "#lib/format.ts";
  import { goto } from "$app/navigation";
  import AppShell from "#lib/components/AppShell.svelte";
  import Sidebar from "#lib/components/Sidebar.svelte";
  import { logout } from "#lib/data.ts";

  import ArrowLeftIcon from "phosphor-svelte/lib/ArrowLeftIcon";
  import ArrowSquareOutIcon from "phosphor-svelte/lib/ArrowSquareOutIcon";
  import ClockIcon from "phosphor-svelte/lib/ClockIcon";
  import ShareFatIcon from "phosphor-svelte/lib/ShareFatIcon";
  import TrashIcon from "phosphor-svelte/lib/TrashIcon";
  import ListIcon from "phosphor-svelte/lib/ListIcon";

  let { data } = $props();
  let removed = $state(new Set<string>());
  const shares = $derived(data.shares.filter((s) => !removed.has(s.id)));
  // let shares = $state<Share[]>(data.shares);
  let error = $state("");
  let busy = $state<string | null>(null);
  let dialog: Dialog;
  let menuOpen = $state(false);
  async function signOut() {
    await logout().catch(() => {});
    goto("/login");
  }

  async function revoke(s: Share) {
    const sure = await dialog.ask({
      title: `Revoke "${s.name}"?`,
      message: "The share link will stop working",
      ok: "Revoke",
      danger: true,
    });
    if (sure === null) {
      return;
    }

    busy = s.id;
    error = "";
    try {
      await deleteShare(s.id);
      removed = new Set([...removed, s.id]);
    } catch (e) {
      error = e instanceof ApiError ? e.message : "Could not revoke link";
    } finally {
      busy = null;
    }
  }
</script>

<svelte:head>
  <title>Share links | {APP_NAME}</title>
</svelte:head>

<AppShell ondropfiles={() => {}} bind:menuOpen>
  {#snippet sidebar()}
    <Sidebar
      storages={data.storages}
      version={data.version}
      folder=""
      collection={null}
      onlogout={signOut}
    />
  {/snippet}

  <section class="mx-auto w-full max-w-3xl px-4 py-3">
    <div class="flex items-center gap-2">
      <button
        type="button"
        aria-label="Open menu"
        class="btn-icon -ml-1.5 md:hidden"
        onclick={() => (menuOpen = true)}
      >
        <ListIcon size={20} />
      </button>
    </div>

    <div class="mt-4">
      <h1 class="text-[22px] font-semibold tracking-[-0.01rem]">Share links</h1>
      <p class="mt-1 text-[13px] text-mute">{shares.length} active</p>
    </div>

    {#if shares.length === 0}
      <div
        class="mt-8 grid place-items-center rounded-xl border border-dashed border-edge px-6 py-16 text-center"
      >
        <ShareFatIcon size={28} class="text-mute" />
        <p class="mt-3 text-[14px] font-medium">No share links yet</p>
        <p class="mt-1 text-[13px] font-mute">
          Share a file or folder from its menu to get a link.
        </p>
      </div>
    {:else}
      <ul
        class="mt-6 divide-y divide-line overflow-hidden rounded-xl border border-line"
      >
        {#each shares as s (s.id)}
          <li class="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
            <div class="flex min-w-0 flex-1 items-center gap-3">
              <span
                class="grid size-9 shrink-0 place-items-center rounded-lg bg-wash text-mute"
              >
                <ShareFatIcon size={18} />
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-[14px] font-medium">{s.name}</p>
                <p
                  class="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-mute"
                >
                  <span class="truncate">{s.storage}{s.path}</span>
                  <span>|</span>
                  <span class="inline-flex items-center gap-1">
                    <ClockIcon size={12} />
                    {s.expires_at
                      ? `expires ${formatDate(s.expires_at)}`
                      : "never expires"}
                  </span>
                </p>
              </div>
            </div>

            <div class="flex items-center gap-2 sm:shrink-0">
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                class="btn-plain h-8! flex-1 px-2.5 text-[13px] sm:flex-none sm:px-3.5 sm:text-[14px]"
                aria-label="Open link for {s.name}"
              >
                <ArrowSquareOutIcon size={15} /> Open
              </a>
              <button
                type="button"
                disabled={busy === s.id}
                onclick={() => revoke(s)}
                class="btn-plain h-8! flex-1 px-2.5 text-[13px] sm:flex-none sm:px-3.5 sm:text-[14px] text-danger"
              >
                <TrashIcon size={16} />
                {busy === s.id ? "Revoking..." : "Revoke"}
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</AppShell>

<Dialog bind:this={dialog} />
