import { loading } from "./loading.svelte.ts";
import type { Collection, FileItem, FileKind, Sort, Storage } from "./types";

// Everything the app knows about the storage API (lumbung-api) is in this file.

/** Empty when the API is on the same address: in dev through Vite, in Docker through nginx. */
const API = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export class ApiError extends Error {
  /** HTTP status, or 0 when the server could not be reached. */
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Answers from Cloudflare or a proxy when the server behind it is off or hangs, and 0. */
const downStatus = new Set([0, 502, 503, 504, 520, 521, 522, 523, 524, 530]);
export const isDown = (e: unknown) =>
  e instanceof ApiError && downStatus.has(e.status);
export const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function request<T>(
  path: string,
  init: RequestInit | undefined,
  timeout: number,
): Promise<T> {
  try {
    const res = await fetch(`${API}/api/${path}`, {
      credentials: "include",
      signal: AbortSignal.timeout(timeout),
      ...init,
    });
    if (res.ok) return (await res.json()) as T;
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.error ??
        (downStatus.has(res.status)
          ? "The server is not answering"
          : `Server error (${res.status})`),
    );
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if ((e as Error).name === "TimeoutError")
      throw new ApiError(504, "The server is taking too long to answer");
    throw new ApiError(
      0,
      navigator.onLine ? "Cannot reach the server" : "You are offline",
    );
  }
}

/** Reading is tried three times, so a short hiccup goes unnoticed. Changes are sent once. */
async function api<T>(
  path: string,
  init?: RequestInit,
  timeout = 20_000,
): Promise<T> {
  loading.count++;
  try {
    for (let attempt = 1; ; attempt++) {
      try {
        return await request<T>(path, init, timeout);
      } catch (e) {
        if (
          init ||
          attempt === 3 ||
          !isDown(e) ||
          (e as ApiError).status === 504
        )
          throw e;
        await pause(attempt * 700);
      }
    }
  } finally {
    loading.count--;
  }
}

// public share endpoints: no login, so no cookie is sent
async function publicRequests<T>(path: string): Promise<T> {
  try {
    const res = await fetch(`${API}/api/public/${path}`, {
      credentials: "omit",
      signal: AbortSignal.timeout(20_000),
    });
    if (res.ok) return (await res.json()) as T;
    const body = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      body?.error ??
        (downStatus.has(res.status)
          ? "The server is not answering"
          : `Server error (${res.status})`),
    );
  } catch (e) {
    if (e instanceof ApiError) {
      throw e;
    }
    if ((e as Error).name === "TimeoutError") {
      throw new ApiError(504, "The server is taking too long to answer");
    }
    throw new ApiError(
      0,
      navigator.onLine ? "Cannot reach the server" : "You are offline",
    );
  }
}

// const send = (method: string, path: string, body: unknown) =>
//   api(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const send = <T = unknown>(method: string, path: string, body: unknown) =>
  api<T>(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** `hdd/a/b.txt` → storage `hdd`, path `/a/b.txt` */
function locate(id: string) {
  const i = id.indexOf("/");
  return i < 0
    ? { storage: id, path: "/" }
    : { storage: id.slice(0, i), path: id.slice(i) };
}
const query = (id: string) => new URLSearchParams(locate(id)).toString();

export const folderUrl = (id: string) =>
  ["/folders", ...id.split("/").filter(Boolean).map(encodeURIComponent)].join(
    "/",
  );

export const login = (password: string) => send("POST", "login", { password });
export const logout = () => send("POST", "logout", {});

interface ApiFile {
  name: string;
  path: string;
  size: number;
  mod_time: string;
  is_dir: boolean;
  /** Only in search results. */
  storage?: string;
}
interface ApiStorage {
  name: string;
  total_size: number;
  used_size: number;
}

const toItem = (storage: string, f: ApiFile): FileItem => ({
  id: `${storage}/${f.path.replace(/^\/+/, "")}`,
  name: f.name,
  kind: f.is_dir ? "folder" : kindOf(f.name),
  size: f.size,
  updatedAt: f.mod_time,
});

/** `version` is that of the API, and missing before 1.2.0. */
export async function listStorages(): Promise<{
  storages: Storage[];
  version?: string;
}> {
  const { storages, version } = await api<{
    storages: ApiStorage[];
    version?: string;
  }>("");
  return {
    storages: storages.map((s) => ({
      name: s.name,
      used: s.used_size,
      total: s.total_size,
    })),
    version,
  };
}

/** Files per request. */
export const PAGE_SIZE = 25;

/** What a list shows: a folder, or with `q` or `collection` files from every storage. */
export interface ListQuery {
  folder: string;
  q: string;
  collection: Collection | null;
  type: FileKind | "";
  sort: Sort;
}
export interface List {
  items: FileItem[];
  /** Everything on the server, folders included. */
  total: number;
  folders: number;
}

/** The server sorts and filters, so every page fits behind the one before. */
export async function listFiles(
  { folder, q, collection, type, sort }: ListQuery,
  offset = 0,
  limit = PAGE_SIZE,
): Promise<List> {
  const params = new URLSearchParams({
    sort,
    limit: `${limit}`,
    offset: `${offset}`,
  });
  const kind = type || (collection === "recent" ? "" : collection);
  if (kind === "folder") params.set("type", kind);
  else if (kind && kind !== "file")
    params.set("ext", extensions[kind].replaceAll(" ", ","));
  if (q) params.set("q", q);
  const everywhere = q || collection;
  const { files, total, folders } = await api<{
    files: ApiFile[];
    total: number;
    folders: number;
  }>(everywhere ? `search?${params}` : `files?${query(folder)}&${params}`);
  return {
    items: files.map((f) => toItem(f.storage ?? locate(folder).storage, f)),
    total,
    folders,
  };
}

/** Lets the server look for files that were changed outside Lumbung. It answers at once and looks in the background. */
export const rescan = () => api("reindex");

/** `hdd/a/b.txt` → `hdd/a` */
export const parentOf = (id: string) => id.slice(0, id.lastIndexOf("/"));

/** How a storage or path is shown: `hdd/a/b` → `HDD/a/b`. Links keep the real name. */
export const label = (id: string) =>
  id.replace(/^[^/]+/, (storage) => storage.toUpperCase());

export const breadcrumb = (folder: string) => {
  const parts = folder.split("/").filter(Boolean);
  return parts.map((name, i) => ({
    id: parts.slice(0, i + 1).join("/"),
    name: i ? name : label(name),
  }));
};

const extensions = {
  image: "jpg jpeg png gif webp svg heic bmp avif",
  video: "mp4 mkv mov webm avi m4v",
  audio: "mp3 wav flac ogg m4a aac",
  document: "pdf doc docx xls xlsx ppt pptx txt md csv odt ods epub",
  archive: "zip rar 7z gz tar xz iso",
  code: "ts tsx js jsx json svelte css html go py sh sql yml yaml xml",
};
const kindByExt = new Map(
  Object.entries(extensions).flatMap(([kind, exts]) =>
    exts.split(" ").map((e) => [e, kind as FileKind] as const),
  ),
);
export const extOf = (name: string) =>
  name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
const kindOf = (name: string): FileKind => kindByExt.get(extOf(name)) ?? "file";

/** Types that both the API serves inline and browsers can show. */
const viewable = new Set(
  "jpg jpeg png gif webp mp4 webm mov mp3 pdf txt".split(" "),
);
export const canView = (f: FileItem) => viewable.has(extOf(f.name));
/** `v` lets the browser keep the file until it changes. */
export const viewUrl = (f: FileItem) =>
  `${API}/api/preview?${query(f.id)}&v=${Date.parse(f.updatedAt)}`;

/** Large photos keep their icon: the whole file would be downloaded for a small tile. */
// ponytail: real image thumbnails need the API to resize them, like it does for video.
const TILE_BYTES = 4 * 1024 * 1024;
const imageTile = new Set("jpg jpeg png gif webp".split(" "));
export function tileUrl(f: FileItem) {
  if (f.kind === "video") return `${viewUrl(f)}&thumb=true`;
  return imageTile.has(extOf(f.name)) && f.size <= TILE_BYTES
    ? viewUrl(f)
    : null;
}
export const downloadUrl = (id: string) => `${API}/api/download?${query(id)}`;

/** Rejects empty, `.`/`..`, path separators and control characters. */
export const validName = (n: string) =>
  n.length > 0 &&
  n.length <= 255 &&
  n !== "." &&
  n !== ".." &&
  !/[\\/\x00-\x1f]/.test(n);

export function addFolder(name: string, parent: string) {
  const { storage, path } = locate(`${parent}/${name}`);
  return send("POST", "folder", { storage, path });
}

export function renameFile(id: string, name: string) {
  const { storage, path } = locate(id);
  return send("PUT", "rename", {
    storage,
    old_path: path,
    new_path: path.slice(0, path.lastIndexOf("/") + 1) + name,
  });
}

export const deleteFile = (id: string) =>
  api(`delete?${query(id)}`, { method: "DELETE" }, 100_000); // big folders take a while

/** Cloudflare refuses bodies above 100 MB and slow requests, so files go up in parts. */
const PART_BYTES = 20 * 1024 * 1024;

const UPLOAD_ATTEMPTS = 8;

/** Not crypto.randomUUID: browsers only have that with HTTPS, and at home there is none. */
const uploadId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

/**
 * Uploads into `folder`. A folder upload's `webkitRelativePath` (a/b/c.txt) recreates a/b.
 * A lost connection is retried for about 40 seconds. Throws a 409 ApiError if the file
 * exists and `overwrite` is off.
 */
export async function uploadFile(
  file: File,
  folder: string,
  overwrite: boolean,
  onprogress: (fraction: number, retrying: boolean) => void,
) {
  const relative = file.webkitRelativePath || file.name;
  if (!relative.split("/").every(validName))
    throw new ApiError(400, "Name contains forbidden characters");
  const target = query(`${folder}/${relative}`);
  const base = `${API}/api/upload?${target}&size=${file.size}&overwrite=${overwrite}&id=${uploadId()}`;
  let offset = 0;
  do {
    const part = file.slice(offset, offset + PART_BYTES);
    for (let attempt = 1; ; attempt++) {
      try {
        await sendPart(`${base}&offset=${offset}`, part, (sent) =>
          onprogress((offset + sent) / (file.size || 1), false),
        );
        break;
      } catch (e) {
        if (!(e instanceof ApiError)) throw e;
        // The last part arrived but its answer got lost: the retry finds the finished file.
        if (
          attempt > 1 &&
          (e.status === 409 || e.status === 404) &&
          offset + part.size === file.size &&
          (await sizeOf(target)) === file.size
        )
          break;
        const temporary =
          e.status === 0 || (e.status >= 500 && e.status !== 507);
        if (!temporary || attempt === UPLOAD_ATTEMPTS) throw e;
        onprogress(offset / (file.size || 1), true);
        await pause(Math.min(attempt * 1500, 10_000));
      }
    }
    offset += part.size;
  } while (offset < file.size);
}

async function sizeOf(target: string) {
  const res = await fetch(`${API}/api/download?${target}`, {
    method: "HEAD",
    credentials: "include",
  }).catch(() => null);
  return res?.ok ? Number(res.headers.get("Content-Length")) : -1;
}

/** A part with no progress for this long is given up and sent again. */
const STALL_MS = 60_000;

// XMLHttpRequest because fetch has no upload progress.
function sendPart(url: string, body: Blob, onprogress: (sent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let stalled: ReturnType<typeof setTimeout>;
    const alive = () => {
      clearTimeout(stalled);
      stalled = setTimeout(() => xhr.abort(), STALL_MS);
    };
    xhr.open("PUT", url);
    xhr.withCredentials = true;
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      alive();
      onprogress(e.loaded);
    };
    xhr.onload = () =>
      xhr.status === 200
        ? resolve()
        : reject(
            new ApiError(
              xhr.status,
              xhr.response?.error ??
                (downStatus.has(xhr.status)
                  ? "The server is not answering"
                  : `Server error (${xhr.status})`),
            ),
          );
    xhr.onerror = xhr.onabort = () =>
      reject(new ApiError(0, "Connection lost"));
    xhr.onloadend = () => clearTimeout(stalled);
    alive();
    xhr.send(body);
  });
}

export interface Share {
  id: string;
  storage: string;
  path: string;
  name: string;
  kind: "file" | "folder";
  size: number | null;
  expires_at: string | null;
  url: string;
}

export async function createShare(
  id: string,
  expiresIn: number | null = null,
): Promise<Share> {
  const { storage, path } = locate(id);
  const { share } = await send<{ share: Share }>("POST", "share", {
    storage,
    path,
    expires_in: expiresIn,
  });
  return share;
}

export async function listShares(): Promise<Share[]> {
  return (await api<{ shares: Share[] }>("shares")).shares;
}

export const deleteShare = (id: string) =>
  api(`share?${new URLSearchParams({ id })}`, { method: "DELETE" });

export interface PublicEntry {
  name: string;
  path: string;
  size: number;
  mod_time: string;
  is_dir: boolean;
}

export interface PublicFileShare {
  kind: "file";
  id: string;
  name: string;
  size: number;
  updatedAt: string;
  expires_at: string | null;
  raw: string;
}

export interface PublicFolderShare {
  kind: "folder";
  id: string;
  name: string;
  path: string;
  expires_at: string | null;
  files: PublicEntry[];
  total: number;
  folders: number;
}

export type PublicShare = PublicFileShare | PublicFolderShare;

export const getPublicShare = (id: string, path = "/"): Promise<PublicShare> =>
  publicRequests<PublicShare>(
    `${encodeURIComponent(id)}?${new URLSearchParams({ path })}`,
  );

export const publicRawUrl = (id: string, path = "/", download = false) => {
  const params = new URLSearchParams({ path });
  if (download) {
    params.set("download", "1");
  }
  return `${API}/api/public/${encodeURIComponent(id)}/raw?${params}`;
};
