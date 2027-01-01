<script lang="ts">
  import { createShare, validName } from "#lib/data.ts";
  import type { FileItem } from "#lib/types.ts";
  import { onMount } from "svelte";
  import Dropdown from "./Dropdown.svelte";

  import CopyIcon from "phosphor-svelte/lib/CopyIcon";
  import ChecksIcon from "phosphor-svelte/lib/ChecksIcon";
  import { derived } from "svelte/store";

  let { item, onclose }: { item: FileItem; onclose: () => void } = $props();

  let el: HTMLDialogElement;
  let expires = $state("never");
  let link = $state("");
  let busy = $state(false);
  let error = $state("");
  let copied = $state(false);
  const expiryOptions = [
    {
      value: "never",
      label: "Never",
    },
    {
      value: "60",
      label: "1 minutes",
    },
    {
      value: "3600",
      label: "1 hour",
    },
    {
      value: "86400",
      label: "1 day",
    },
    {
      value: "604800",
      label: "7 days",
    },
    {
      value: "2592000",
      label: "30 days",
    },
    {
      value: "custom",
      label: "Custom",
    },
  ];

  type Unit = "minutes" | "hours" | "days";
  let customAmount = $state(1);
  let customUnit = $state<Unit>("days");
  const unitOptions: { value: Unit; label: string }[] = [
    {
      value: "minutes",
      label: "Minutes",
    },
    {
      value: "hours",
      label: "Hours",
    },
    {
      value: "days",
      label: "Days",
    },
  ];
  const unitSeconds: Record<Unit, number> = {
    minutes: 60,
    hours: 3600,
    days: 86400,
  };

  onMount(() => el.showModal());

  const seconds = $derived(
    expires === "custom"
      ? customAmount * unitSeconds[customUnit]
      : expires === "never"
        ? null
        : Number(expires),
  );
  async function create() {
    busy = true;
    error = "";
    try {
      const share = await createShare(item.id, seconds);
      link = `${location.origin}${share.url}`;
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not create link";
    } finally {
      busy = false;
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(link);
    copied = true;
    setTimeout(() => (copied = false), 1500);
  }
</script>

<dialog
  bind:this={el}
  aria-labelledby="share-title"
  class="m-auto w-full max-w-80 overflow-visible rounded-2xl bg-surface p-6 text-ink shadow-2xl backdrop:bg-black/35"
  {onclose}
  onclick={(e) => e.target === el && el.close()}
>
  <h2 id="share-title" class="text-[17px] font-semibold wrap-break-word">
    {item.name}
  </h2>
  <p class="mt-2 text-[14px] leading-5 text-mute">Share Link</p>

  <div class="mt-4 flex items-center">
    <Dropdown
      label="Expires"
      options={expiryOptions}
      value={expires}
      onchange={(v) => (expires = v)}
    />
  </div>

  <!-- custom form -->
  {#if expires === "custom"}
    <div class="mt-2 flex gap-2">
      <div class="w-22 shrink-0 [&_button]:w-full [&_button]:justify-between">
        <Dropdown
          label="Unit"
          options={unitOptions}
          value={customUnit}
          onchange={(v) => (customUnit = v)}
        />
      </div>
      <input
        type="number"
        min="1"
        bind:value={customAmount}
        aria-label="Custom duration"
        class="h-10 w-full rounded-lg border border-edge px-3 text-[14px]"
      />
    </div>
  {/if}

  {#if error}
    <p role="alert" class="mt-2 text-[13px] text-danger">{error}</p>
  {/if}

  {#if link}
    <div class="mt-4 flex gap-2">
      <input
        readonly
        value={link}
        aria-label="Share Link"
        class="h-10 min-w-0 flex-1 rounded-lg border border-edge px-3 text-[14px]"
        onfocus={(e) => e.currentTarget.select()}
      />
      <button type="button" class="btn-plain shrink-0 h-10!" onclick={copy}>
        <!-- {copied ? "Copied" : "Copy"} -->
        {#if copied}
          <ChecksIcon size="17" />
        {:else}
          <CopyIcon size="17" />
        {/if}
      </button>
    </div>
  {/if}

  <div class="mt-6 flex justify-end gap-2">
    <button type="button" class="btn-plain" onclick={() => el.close()}>
      Close
    </button>
    <button type="button" class="btn-dark" disabled={busy} onclick={create}>
      {busy ? "Creating..." : "Create link"}
    </button>
  </div>
</dialog>
