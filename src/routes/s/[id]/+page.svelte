<script lang="ts">
  import { APP_NAME } from "#lib/components/Logo.svelte";
  import { publicRawUrl } from "#lib/data.ts";
  import { formatSize } from "#lib/format.ts";
  import ArrowBendUpLeftIcon from "phosphor-svelte/lib/ArrowBendUpLeftIcon";
  import DownloadSimple from "phosphor-svelte/lib/DownloadSimpleIcon";
  import Logo from "#lib/components/Logo.svelte";

  let { data } = $props();
  const raw = $derived(publicRawUrl(data.id));
  const download = $derived(publicRawUrl(data.id, "/", true));
  const ext = $derived(data.name.split(".").pop()?.toLowerCase() ?? "");
  const parentPath = $derived(
    data.kind === "folder" && data.path !== "/"
      ? data.path.slice(0, data.path.lastIndexOf("/")) || "/"
      : "/",
  );
</script>

<svelte:head><title>{data.name} | {APP_NAME}</title></svelte:head>

<!-- <div class="mb-6"></div> -->
<main class="flex min-h-dvh flex-col bg-surface px-6 py-6 sm:px-10 sm:py-8">
  <a href="/" class="mb-6 self-start rounded-md">
    <Logo />
  </a>
  <div class="mx-auto w-full max-w-3xl">
    <h1 class="text-[22px] font-semibold wrap-break-word">{data.name}</h1>

    {#if data.kind === "file"}
      <p class="mt-1 text-[13px] text-mute">{formatSize(data.size)}</p>

      <div
        class="mt-6 grid place-items-center rounded-xl border border-line bg-wash p-4"
      >
        {#if ["jpg", "jpeg", "png", "gif", "webp", "svg", "avif"].includes(ext)}
          <img
            src={raw}
            alt={data.name}
            class="max-h-[70dvh] max-w-full rounded-lg object-contain"
          />
        {:else if ["mp4", "webm", "mov", "mkv"].includes(ext)}
          <!-- svelte-ignore a11y_media_has_caption -->
          <video src={raw} controls class="max-h-[70dvh] max-w-full rounded-lg"
          ></video>
        {:else if ["mp3", "wav", "ogg", "m4a", "flac"].includes(ext)}
          <audio src={raw} controls class="w-full"></audio>
        {:else if ext === "pdf"}
          <iframe
            src={raw}
            title={data.name}
            class="h-[70dvh] w-full rounded-lg bg-white"
          ></iframe>
        {:else}
          <p class="py-10 text-[14px] text-mute">
            No preview. Download the file to open it.
          </p>
        {/if}
      </div>

      <a href={download} class="btn-dark mt-4" download={data.name}>
        <DownloadSimple />
      </a>
    {:else}
      <p class="mt-1 text-[13px] text-mute">
        {data.total} items | {data.folders} folders
      </p>

      {#if data.path !== "/"}
        <a href="?path={encodeURIComponent(parentPath)}" class="btn-plain mt-4">
          <ArrowBendUpLeftIcon />
        </a>
      {/if}

      <ul class="mt-4 divide-y divide-line rounded-xl border border-line">
        {#each data.files as f (f.path)}
          <li class="flex items-center gap-3 px-4 py-3">
            {#if f.is_dir}
              <a
                href="?path={encodeURIComponent(f.path)}"
                class="min-w-0 flex-1 truncate text-[14px] font-medium hover:underline"
              >
                {f.name}
              </a>
            {:else}
              <span class="min-w-0 flex-1 truncate text-[14px]">{f.name}</span>
              <span class="text-[12px] text-mute">{formatSize(f.size)}</span>
              <a
                href={publicRawUrl(data.id, f.path, true)}
                class="btn-plain h-8!"
                download={f.name}
              >
                <DownloadSimple />
              </a>
            {/if}
          </li>
        {/each}
        {#if data.files.length === 0}
          <li class="px-4 py-8 text-center text-[14px] text-mute">
            Empty Folder
          </li>
        {/if}
      </ul>
    {/if}
  </div>
</main>
