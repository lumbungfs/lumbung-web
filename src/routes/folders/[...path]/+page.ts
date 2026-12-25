import { error, redirect } from '@sveltejs/kit';
import { ApiError, folderUrl, listFiles, listStorages, type List, type ListQuery } from '#lib/data.ts';
import type { Collection, FileKind, Sort } from '#lib/types.ts';

const known = <T extends string>(value: string | null, options: Record<T, true>) => (value && value in options ? (value as T) : null);
const collections: Record<Collection, true> = { recent: true, image: true, video: true, audio: true, document: true };
const types: Record<Exclude<FileKind, 'file'>, true> = { folder: true, image: true, video: true, audio: true, document: true, archive: true, code: true };
const sorts: Record<Sort, true> = { newest: true, oldest: true, 'name-asc': true, 'name-desc': true, size: true };

export async function load({ params, url }) {
  const folder = params.path ?? '';
  const q = url.searchParams.get('q')?.trim() ?? '';
  const query: ListQuery = {
    folder,
    q,
    collection: q || folder ? null : known(url.searchParams.get('show'), collections),
    type: known(url.searchParams.get('type'), types) ?? '',
    sort: known(localStorage.getItem('sort'), sorts) ?? 'newest',
  };
  const empty: List = { items: [], total: 0, folders: 0 };

  try {
    const [{ storages, version }, list] = await Promise.all([listStorages(), folder || q || query.collection ? listFiles(query) : empty]);
    if (!folder && !q && !query.collection && storages.length === 1) redirect(307, folderUrl(storages[0]!.name));
    return { query, storages, version, list };
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    if (e.status === 401) redirect(307, '/login');
    error(e.status || 503, e.status === 404 ? 'Folder not found' : e.message);
  }
}
