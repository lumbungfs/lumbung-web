<script lang="ts">
  import FolderPlusIcon from 'phosphor-svelte/lib/FolderPlusIcon';
  import FolderOpenIcon from 'phosphor-svelte/lib/FolderOpenIcon';
  import PlusIcon from 'phosphor-svelte/lib/PlusIcon';
  import UploadSimpleIcon from 'phosphor-svelte/lib/UploadSimpleIcon';

  let { onupload, onnewfolder }: {
    /** A folder upload keeps each file's `webkitRelativePath`. */
    onupload: (files: File[]) => void;
    onnewfolder: () => void;
  } = $props();

  let open = $state(false);
  let root: HTMLElement;
  let filePicker: HTMLInputElement;
  let folderPicker: HTMLInputElement;

  const pick = (e: Event & { currentTarget: HTMLInputElement }) => {
    onupload([...(e.currentTarget.files ?? [])]);
    e.currentTarget.value = '';
  };
  const items = [
    { label: 'Upload files', icon: UploadSimpleIcon, run: () => filePicker.click() },
    { label: 'Upload folder', icon: FolderOpenIcon, run: () => folderPicker.click() },
    { label: 'New folder', icon: FolderPlusIcon, run: () => onnewfolder() },
  ];
</script>

<svelte:window
  onclick={(e) => open && !root.contains(e.target as Node) && (open = false)}
  onkeydown={(e) => e.key === 'Escape' && (open = false)}
/>

<div class="relative" bind:this={root}>
  <button type="button" aria-label="Add files" aria-haspopup="menu" aria-expanded={open} class="btn-dark" onclick={() => (open = !open)}>
    <PlusIcon size={16} weight="bold" /> Add
  </button>
  {#if open}
    <div role="menu" aria-label="Add files" class="popup absolute top-full right-0 z-20 mt-1 w-48">
      {#each items as it (it.label)}
        <button
          type="button"
          role="menuitem"
          class="popup-item"
          onclick={() => {
            open = false;
            it.run();
          }}
        >
          <it.icon size={18} />
          {it.label}
        </button>
      {/each}
    </div>
  {/if}
  <input bind:this={filePicker} type="file" multiple hidden onchange={pick} />
  <input bind:this={folderPicker} type="file" webkitdirectory hidden onchange={pick} />
</div>
