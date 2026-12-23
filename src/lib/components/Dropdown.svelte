<script lang="ts" generics="T extends string">
  import CaretDownIcon from 'phosphor-svelte/lib/CaretDownIcon';
  import CheckIcon from 'phosphor-svelte/lib/CheckIcon';

  let { options, value, onchange, label }: {
    options: { value: T; label: string }[];
    value: T;
    onchange: (v: T) => void;
    /** Accessible name; the button shows the selected option. */
    label: string;
  } = $props();

  let open = $state(false);
  let root: HTMLElement;
</script>

<svelte:window
  onclick={(e) => open && !root.contains(e.target as Node) && (open = false)}
  onkeydown={(e) => e.key === 'Escape' && (open = false)}
/>

<div class="relative" bind:this={root}>
  <button type="button" aria-label={label} aria-haspopup="listbox" aria-expanded={open} class="btn gap-1.5 px-2.5 hover:bg-hover" onclick={() => (open = !open)}>
    {options.find((o) => o.value === value)?.label}
    <CaretDownIcon size={14} class="text-mute" />
  </button>
  {#if open}
    <ul role="listbox" aria-label={label} class="popup absolute top-full left-0 z-20 mt-1 min-w-44 sm:right-0 sm:left-auto">
      {#each options as o (o.value)}
        <li role="presentation">
          <button
            type="button"
            role="option"
            aria-selected={o.value === value}
            class="popup-item justify-between"
            onclick={() => {
              onchange(o.value);
              open = false;
            }}
          >
            {o.label}
            {#if o.value === value}<CheckIcon size={16} />{/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>
