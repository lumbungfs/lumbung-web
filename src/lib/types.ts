export type FileKind = 'folder' | 'image' | 'video' | 'audio' | 'document' | 'archive' | 'code' | 'file';
export type Sort = 'newest' | 'oldest' | 'name-asc' | 'name-desc' | 'size';
export type View = 'grid' | 'list';

/** Lists that collect files from every storage instead of showing one folder. */
export type Collection = 'recent' | 'image' | 'video' | 'audio' | 'document';

export interface FileItem {
  /** `storage/path/to/file` */
  id: string;
  name: string;
  kind: FileKind;
  size: number;
  updatedAt: string;
}

export interface Storage {
  name: string;
  used: number;
  /** 0 when unknown. */
  total: number;
}
