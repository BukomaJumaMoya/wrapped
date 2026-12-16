import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { backend } from '../lib/backend';
import { RESULTS } from './results';

/** "Tessa Nakabiri" → "tessa-nakabiri". Used to match photos to people. */
export const slugify = (name: string) =>
  name.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Photos committed to the repo in src/assets/photos/, keyed by slug of the file name.
const files = import.meta.glob('../assets/photos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const LOCAL_PHOTOS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [slugify(path.split('/').pop()!.replace(/\.[^.]+$/, '')), url])
);

/** Everyone who appears in the results: winners first, then other nominees. */
export function allPeople(): string[] {
  const seen = new Map<string, string>();
  for (const r of Object.values(RESULTS.awards)) {
    for (const n of [r.winner, ...r.nominees.map(x => x.name)]) {
      const s = slugify(n);
      if (s && !seen.has(s) && !/^(winner|nominee-[a-z])$/.test(s)) seen.set(s, n);
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

interface Ctx { photoFor: (name: string | null | undefined) => string | null; loaded: boolean; refresh: () => Promise<void> }
const PhotoCtx = createContext<Ctx>({ photoFor: () => null, loaded: true, refresh: async () => {} });

/** Loads uploaded photos once; falls back to files in src/assets/photos. */
export function PhotosProvider({ children }: { children: ReactNode }) {
  const [remote, setRemote] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const refresh = useCallback(async () => {
    try { setRemote(await backend.photos()); } catch { /* offline: local files still work */ }
    setLoaded(true);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const photoFor = useCallback((name: string | null | undefined) => {
    if (!name) return null;
    const parts = name.split(/\s*&\s*/);
    const s = slugify(parts[0]);
    return remote[s] ?? LOCAL_PHOTOS[s] ?? null;
  }, [remote]);
  return <PhotoCtx.Provider value={{ photoFor, loaded, refresh }}>{children}</PhotoCtx.Provider>;
}

export const usePhotos = () => useContext(PhotoCtx);
