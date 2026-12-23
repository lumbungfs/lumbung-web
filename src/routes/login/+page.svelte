<script lang="ts">
  import { goto } from '$app/navigation';
  import Logo, { APP_NAME } from '#lib/components/Logo.svelte';
  import { ApiError, login } from '#lib/data.ts';
  import EyeIcon from 'phosphor-svelte/lib/EyeIcon';
  import EyeSlashIcon from 'phosphor-svelte/lib/EyeSlashIcon';

  let password = $state('');
  let show = $state(false);
  let error = $state('');
  let busy = $state(false);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    busy = true;
    error = '';
    try {
      await login(password);
      await goto('/folders', { replace: true });
    } catch (err) {
      const status = err instanceof ApiError ? err.status : -1;
      error = status === 401 ? 'Wrong password' : status === 429 ? 'Too many attempts. Try again in a minute.' : (err as Error).message;
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>Log in · {APP_NAME}</title></svelte:head>

<main class="flex min-h-dvh flex-col bg-surface px-6 py-6 sm:px-10 sm:py-8">
  <Logo />

  <form class="mx-auto my-auto w-full max-w-[20rem] pb-16" onsubmit={submit}>
    <h1 class="text-[24px] leading-8 font-semibold tracking-[-0.02em]">Log in to your storage</h1>

    <label for="password" class="mt-7 block text-[14px] font-medium">Password</label>
    <div class="relative mt-1.5">
      <!-- svelte-ignore a11y_autofocus -->
      <input
        id="password"
        autofocus
        type={show ? 'text' : 'password'}
        bind:value={password}
        autocomplete="current-password"
        maxlength="200"
        required
        aria-invalid={!!error}
        aria-describedby="login-error"
        class="h-11 w-full rounded-lg border px-3 pr-11 text-[15px] {error ? 'border-danger' : 'border-edge'}"
      />
      <button
        type="button"
        aria-label={show ? 'Hide password' : 'Show password'}
        class="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-mute hover:text-ink"
        onclick={() => (show = !show)}
      >
        {#if show}<EyeSlashIcon size={18} />{:else}<EyeIcon size={18} />{/if}
      </button>
    </div>
    <p id="login-error" role="alert" class="min-h-7 pt-1.5 text-[13.5px] text-danger">{error}</p>

    <button type="submit" disabled={busy} class="btn-dark mt-1 h-11 w-full text-[15px]">{busy ? 'Logging in…' : 'Log in'}</button>
  </form>
</main>
