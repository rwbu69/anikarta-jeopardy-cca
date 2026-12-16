import Dexie, { type Table } from 'dexie';
import { useEffect, useState } from 'react';

export interface MediaRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  blob: Blob;
  createdAt: number;
}

class AnikartaMediaDB extends Dexie {
  media!: Table<MediaRecord, string>;

  constructor() {
    super('anikarta_media_db');
    this.version(1).stores({
      media: 'id, name, mimeType, createdAt',
    });
  }
}

export const mediaDb = new AnikartaMediaDB();

const IDB_PREFIX = 'idb://';
const objectUrlCache = new Map<string, string>();

export function isIdbUri(uri?: string): boolean {
  return typeof uri === 'string' && uri.startsWith(IDB_PREFIX);
}

export function extractMediaId(uri: string): string {
  return uri.slice(IDB_PREFIX.length);
}

export async function saveMediaFile(file: File): Promise<string> {
  const id = `media_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const record: MediaRecord = {
    id,
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    blob: file,
    createdAt: Date.now(),
  };
  await mediaDb.media.put(record);
  return `${IDB_PREFIX}${id}`;
}

export async function getMediaRecord(uri: string): Promise<MediaRecord | undefined> {
  if (!isIdbUri(uri)) return undefined;
  return mediaDb.media.get(extractMediaId(uri));
}

export async function resolveMediaUrl(uri?: string): Promise<string> {
  if (!uri) return '';
  if (!isIdbUri(uri)) return uri;

  const cached = objectUrlCache.get(uri);
  if (cached) return cached;

  const record = await getMediaRecord(uri);
  if (!record) return '';

  const url = URL.createObjectURL(record.blob);
  objectUrlCache.set(uri, url);
  return url;
}

export async function exportMediaAsDataUrl(uri: string): Promise<{ name: string; mimeType: string; dataUrl: string } | null> {
  const record = await getMediaRecord(uri);
  if (!record) return null;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(record.blob);
  });

  return {
    name: record.name,
    mimeType: record.mimeType,
    dataUrl,
  };
}

export async function importMediaFromDataUrl(id: string, name: string, mimeType: string, dataUrl: string): Promise<string> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const cleanId = id.startsWith(IDB_PREFIX) ? extractMediaId(id) : id;
  await mediaDb.media.put({
    id: cleanId,
    name,
    mimeType: mimeType || blob.type || 'audio/mpeg',
    size: blob.size,
    blob,
    createdAt: Date.now(),
  });
  const uri = `${IDB_PREFIX}${cleanId}`;
  objectUrlCache.delete(uri);
  return uri;
}

export function useMediaUrl(uri?: string): { url: string; loading: boolean; missing: boolean } {
  const isIdb = isIdbUri(uri);
  const [idbResult, setIdbResult] = useState<{ uri: string; url: string; missing: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    if (!uri || !isIdb) return;

    resolveMediaUrl(uri)
      .then((resolved) => {
        if (active) setIdbResult({ uri, url: resolved, missing: !resolved });
      })
      .catch(() => {
        if (active) setIdbResult({ uri, url: '', missing: true });
      });

    return () => {
      active = false;
    };
  }, [uri, isIdb]);

  if (!uri) return { url: '', loading: false, missing: false };
  if (!isIdb) return { url: uri, loading: false, missing: false };
  if (idbResult?.uri === uri) {
    return { url: idbResult.url, loading: false, missing: idbResult.missing };
  }
  return { url: '', loading: true, missing: false };
}
