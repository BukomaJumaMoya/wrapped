import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { Results } from '../lib/backend';
import { initials } from '../content/results';
import { usePhotos } from '../content/photos';

const ease = [0.16, 1, 0.3, 1] as const;

/** Live vote bars: one row per option, the leader in the scene colour. */
export function VoteBars({ options, results, big }: { options: string[]; results: Results | null; big?: boolean }) {
  const total = results?.total ?? 0;
  const top = Math.max(0, ...options.map(o => results?.counts[o] ?? 0));
  return (
    <div className={`vbars${big ? ' big' : ''}`}>
      {options.map((o, i) => {
        const n = results?.counts[o] ?? 0;
        const pc = total ? Math.round((n * 100) / total) : 0;
        return (
          <motion.div key={o} className={`vb${total && n === top ? ' lead' : ''}`} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08, duration: 0.7, ease }}>
            <span className="vn">{o}</span>
            <span className="vt"><motion.i animate={{ width: `${pc}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} /></span>
            <b>{pc}%</b>
          </motion.div>
        );
      })}
      <p className="vtotal">{total === 1 ? '1 vote' : `${total} votes`}</p>
    </div>
  );
}

/** Face photo if one exists (uploaded or in src/assets/photos), otherwise initials. */
export function Avatar({ name, photo, className = 'av' }: { name: string; photo?: string | null; className?: string }) {
  const { photoFor } = usePhotos();
  const src = photoFor(name) ?? photo ?? null;
  return <div className={className}>{src ? <img src={src} alt={name} /> : <span>{initials(name)}</span>}</div>;
}

/** Small round face, only when a photo exists. */
export function Face({ name, className = 'face' }: { name: string; className?: string }) {
  const { photoFor } = usePhotos();
  const src = photoFor(name);
  return src ? <img className={className} src={src} alt="" /> : null;
}

/** A holographic card pack that rips open when `ripped` turns true. */
export function Pack({ ripped, title, side, no }: { ripped: boolean; title: string; side: string; no: string }) {
  return (
    <motion.div className={`pack${ripped ? ' rip' : ''}`} initial={{ opacity: 0, y: 60, rotate: -4, scale: 0.9 }} animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }} transition={{ duration: 1, ease }}>
      <div className="tear holo-foil" />
      <div className="pk holo-foil">
        <span className="pk-t">{title.split('|').map((l, i) => <span key={i}>{l}<br /></span>)}</span>
        <span className="pk-v">2026 WRAPPED</span>
        <span className="pk-f"><span>{side}</span><span>{no}</span></span>
      </div>
      <p className="pk-hint">Tap to rip open</p>
    </motion.div>
  );
}

/** Slot-machine name: cycles through decoys, slows down, lands on the winner. */
export function ShuffleName({ pool, final, onLand, className }: { pool: string[]; final: string; onLand?: () => void; className?: string }) {
  const [shown, setShown] = useState(pool[0] ?? final);
  const [landed, setLanded] = useState(false);
  const land = useRef(onLand);
  land.current = onLand;
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || pool.length < 2) { setShown(final); setLanded(true); land.current?.(); return; }
    let i = 0, delay = 55, t: number;
    const step = () => {
      i++;
      if (delay > 230) { setShown(final); setLanded(true); land.current?.(); return; }
      setShown(pool[i % pool.length]);
      delay *= 1.13;
      t = window.setTimeout(step, delay);
    };
    t = window.setTimeout(step, 450);
    return () => clearTimeout(t);
  }, [pool, final]);
  return (
    <div className={`shuffle ${className ?? ''}${landed ? ' landed' : ''}`} aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={shown + landed} initial={{ y: '60%', opacity: 0, filter: 'blur(6px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)', scale: landed ? [1.18, 1] : 1 }} exit={{ y: '-60%', opacity: 0 }} transition={{ duration: landed ? 0.6 : 0.09, ease }}>
          {shown}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/** Emoji reactions from phones float up the right edge of the screen. */
export function ReactionLayer({ subscribe }: { subscribe: (cb: (e: string) => void) => () => void }) {
  const [items, setItems] = useState<{ id: number; e: string; x: number; d: number }[]>([]);
  useEffect(() => {
    let id = 0;
    return subscribe(e => {
      const it = { id: ++id, e, x: 70 + Math.random() * 26, d: 3.2 + Math.random() * 1.6 };
      setItems(list => [...list.slice(-40), it]);
      window.setTimeout(() => setItems(list => list.filter(x => x.id !== it.id)), it.d * 1000 + 200);
    });
  }, [subscribe]);
  return (
    <div className="reactions" aria-hidden="true">
      {items.map(it => (
        <motion.span key={it.id} style={{ left: `${it.x}%` }} initial={{ y: 0, opacity: 0, scale: 0.4 }} animate={{ y: '-75vh', opacity: [0, 1, 1, 0], scale: [0.4, 1.2, 1, 0.9], x: [0, -20, 18, -10] }} transition={{ duration: it.d, ease: 'easeOut' }}>
          {it.e}
        </motion.span>
      ))}
    </div>
  );
}
