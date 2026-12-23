<script lang="ts" module>
  import type { FileKind } from '#lib/types.ts';
  import CodeIcon from 'phosphor-svelte/lib/CodeIcon';
  import FileIcon from 'phosphor-svelte/lib/FileIcon';
  import FilePdfIcon from 'phosphor-svelte/lib/FilePdfIcon';
  import FileTextIcon from 'phosphor-svelte/lib/FileTextIcon';
  import FileZipIcon from 'phosphor-svelte/lib/FileZipIcon';
  import FilmStripIcon from 'phosphor-svelte/lib/FilmStripIcon';
  import ImageIcon from 'phosphor-svelte/lib/ImageIcon';
  import MusicNotesIcon from 'phosphor-svelte/lib/MusicNotesIcon';
  import TableIcon from 'phosphor-svelte/lib/TableIcon';
  import { extOf } from '#lib/data.ts';

  const looks: Record<Exclude<FileKind, 'folder'>, { icon: typeof FileIcon; color: string }> = {
    image: { icon: ImageIcon, color: 'text-[light-dark(#1c7a43,#74cf98)]' },
    video: { icon: FilmStripIcon, color: 'text-[light-dark(#bf4124,#f59a80)]' },
    audio: { icon: MusicNotesIcon, color: 'text-[light-dark(#ad2f6d,#ee8fbd)]' },
    document: { icon: FileTextIcon, color: 'text-[light-dark(#1f5fb8,#86b6f5)]' },
    archive: { icon: FileZipIcon, color: 'text-[light-dark(#8a6116,#dcb562)]' },
    code: { icon: CodeIcon, color: 'text-[light-dark(#17717a,#74cbd3)]' },
    file: { icon: FileIcon, color: 'text-[light-dark(#5f5f5f,#b5b5b5)]' },
  };
  const pdf = { icon: FilePdfIcon, color: 'text-[light-dark(#b92c2c,#f48f8f)]' };
  const sheet = { icon: TableIcon, color: 'text-[light-dark(#1c7a43,#74cf98)]' };
  const byExt: Record<string, typeof pdf> = { pdf, xls: sheet, xlsx: sheet, csv: sheet, ods: sheet };
</script>

<script lang="ts">
  let { kind, name = '', size = 32 }: { kind: FileKind; name?: string; size?: number } = $props();
</script>

{#if kind === 'folder'}
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" class="shrink-0">
    <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h6.200a2.5 2.5 0 0 1 1.8.770L15.2 8.500H26.500A2.5 2.5 0 0 1 29 11v13H3z" fill="#e0a02c" />
    <rect x="3" y="11.5" width="26" height="15" rx="2.5" fill="#f7c558" />
  </svg>
{:else}
  {@const look = byExt[extOf(name)] ?? looks[kind]}
  <span class="grid shrink-0 place-items-center rounded-lg bg-current/12 {look.color}" style="width: {size}px; height: {size}px" aria-hidden="true">
    <look.icon size={size * 0.56} />
  </span>
{/if}
