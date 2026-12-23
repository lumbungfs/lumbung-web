<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import Logo, { APP_NAME } from '#lib/components/Logo.svelte';
  import { ApiError, listStorages } from '#lib/data.ts';

  const down = $derived(page.status >= 502);
  const title = $derived(down ? 'Cannot open your files' : page.status === 404 ? 'Not found' : 'Something went wrong');
  const retry = () => goto(page.url.href, { replace: true, refreshAll: true });

  // Comes back by itself once the server does.
  $effect(() => {
    if (!down) return;
    const timer = setInterval(async () => {
      const back = await listStorages().then(() => true, (e) => e instanceof ApiError && e.status === 401);
      if (back) retry();
    }, 10_000);
    return () => clearInterval(timer);
  });
</script>

<svelte:head><title>{title} · {APP_NAME}</title></svelte:head>

<main class="flex min-h-dvh flex-col bg-surface px-6 py-6 sm:px-10 sm:py-8">
  <a href="/folders" class="self-start rounded-md"><Logo /></a>
  <div class="mx-auto my-auto w-full max-w-[24rem] pb-16">
    <h1 class="text-[24px] leading-8 font-semibold tracking-[-0.02em]">{title}</h1>
    <p class="mt-2 text-[15px] leading-6 text-mute">
      {page.error?.message}.
      {#if down}Check that it is on and has internet. This page tries again every 10 seconds.{/if}
    </p>
    <div class="mt-6 flex gap-2">
      <button type="button" class="btn-dark" onclick={retry}>Try again</button>
      {#if !down}<a href="/folders" class="btn-plain">Back to my files</a>{/if}
    </div>
  </div>
</main>
