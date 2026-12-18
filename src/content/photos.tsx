import { createContext, Fragment, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { backend } from '../lib/backend';
import { AWARDS, setAwards } from './awards';
import { applyOverrides, isPlaceholder, resultFor } from './results';
import { setEvent } from './event';
import { rebuildShow } from './show';

/** "Tessa Nakabiri" → "tessa-nakabiri". Used to match photos to people. */
export const slugify = (name: string) =>
  name.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// Photos committed to the repo in src/assets/photos/, keyed by slug of the file name.
const files = import.meta.glob('../assets/photos/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const LOCAL_PHOTOS: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [slugify(path.split('/').pop()!.replace(/\.[^.]+$/, '')), url])
);

/** Everyone who appears in the winners and nominees, alphabetical. */
export function allPeople(): string[] {
  const seen = new Map<string, string>();
  for (const a of AWARDS) {
    const r = resultFor(a.id);
    for (const n of [r.winner, ...r.nominees.map(x => x.name)]) {
      for (const part of n.split(/\s*&\s*/)) {
        const s = slugify(part);
        if (s && !seen.has(s) && !isPlaceholder(part)) seen.set(s, part.trim());
      }
    }
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

interface Ctx { photoFor: (name: string | null | undefined) => string | null; loaded: boolean; refresh: (what?: 'all' | 'photos') => Promise<void> }
const DataCtx = createContext<Ctx>({ photoFor: () => null, loaded: true, refresh: async () => {} });

/**
 * Loads saved winners/nominees and uploaded photos before the app renders, so the show,
 * cards and polls all use them. refresh() reloads both (after saving in /admin).
 */
export function PhotosProvider({ children }: { children: ReactNode }) {
  const [remote, setRemote] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(async (what: 'all' | 'photos' = 'all') => {
    if (what === 'photos') { setRemote(await backend.photos().catch(() => ({}))); return; }
    const [photos, categories, results, eventConfig] = await Promise.all([
      backend.photos().catch(() => ({} as Record<string, string>)),
      backend.awardCategories().catch(() => null),
      backend.awardResults().catch(() => ({})),
      backend.eventConfig().catch(() => null)
    ]);
    setAwards(categories);
    setEvent(eventConfig);
    applyOverrides(results);
    rebuildShow();
    setRemote(photos);
    setVersion(v => v + 1);
    setLoaded(true);
  }, []);
  useEffect(() => {
    refresh();
    // Never hold the app hostage to a slow network: render with defaults after 6 s.
    const t = window.setTimeout(() => setLoaded(true), 6000);
    const unsubPhotos = backend.onPhotos?.(setRemote);
    return () => { clearTimeout(t); unsubPhotos?.(); };
  }, [refresh]);
  const photoFor = useCallback((name: string | null | undefined) => {
    if (!name) return null;
    const full = slugify(name);
    if (remote[full] || LOCAL_PHOTOS[full]) return remote[full] ?? LOCAL_PHOTOS[full];
    for (const part of name.split(/\s*&\s*/)) {
      const s = slugify(part);
      if (remote[s] || LOCAL_PHOTOS[s]) return remote[s] ?? LOCAL_PHOTOS[s];
    }
    return null;
  }, [remote]);
  if (!loaded) return <div className="boot" aria-label="Loading" />;
  return <DataCtx.Provider value={{ photoFor, loaded, refresh }}><Fragment key={version}>{children}</Fragment></DataCtx.Provider>;
}


export const usePhotos = () => useContext(DataCtx);
