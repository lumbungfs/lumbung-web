<script lang="ts">
  import '@fontsource-variable/hanken-grotesk';
  import '../app.css';

  import { navigating } from '$app/state';
  import { online } from 'svelte/reactivity/window';
  import logo from '#lib/assets/logo.svg';
  import { loading } from '#lib/loading.svelte.ts';

  let { children } = $props();
</script>

<svelte:head><link rel="icon" href={logo} /></svelte:head>

{#if navigating.to || loading.count}
  <div class="loading-bar" role="progressbar" aria-label="Loading"></div>
{/if}

{#if online.current === false}
  <p role="status" class="popup fixed bottom-4 left-1/2 z-50 -translate-x-1/2 px-4 py-2.5 text-[14px] whitespace-nowrap">You are offline</p>
{/if}

{@render children()}
