import { forwardRef, useEffect, useMemo, useState } from 'react';
import { AWARDS, type Award } from '../content/awards';
import { EVENT } from '../content/event';
import { initials, resultFor } from '../content/results';
import type { BgMode } from '../content/show';
import { PALETTES } from '../lib/palette';
import { cssFallback, renderArt } from '../lib/ripple';
import './card.css';

export type CardFormat = 'story' | 'post';
export const CARD_SIZE: Record<CardFormat, { w: number; h: number }> = { story: { w: 1080, h: 1920 }, post: { w: 1080, h: 1350 } };

const hash = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);
const MODES: BgMode[] = ['ripple', 'flow', 'bands'];

/** Name size steps down for long names so they never break the layout. */
function nameSize(name: string, format: CardFormat) {
  const n = name.length, big = format === 'story';
  if (n <= 8) return big ? 150 : 128;
  if (n <= 12) return big ? 120 : 104;
  if (n <= 18) return big ? 100 : 88;
  if (n <= 26) return big ? 84 : 74;
  return big ? 72 : 64;
}

interface Props { award: Award; format: CardFormat; artScale?: number; onReady?: () => void }

/**
 * The downloadable award card, drawn at its real pixel size (1080 wide).
 * Scale it with CSS for previews; export it at 2x for print-quality PNGs.
 */
export const AwardCard = forwardRef<HTMLDivElement, Props>(function AwardCard({ award, format, artScale = 1, onReady }, ref) {
  const r = resultFor(award.id);
  const pal = PALETTES[award.palette];
  const { w, h } = CARD_SIZE[format];
  const no = AWARDS.findIndex(a => a.id === award.id) + 1;
  const seed = hash(award.id);
  const mode = MODES[seed % MODES.length];
  const [art, setArt] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    // Draw the art after first paint so a gallery of cards stays responsive.
    const t = window.setTimeout(() => setArt(renderArt(award.palette, mode, Math.round(w * artScale), Math.round(h * artScale), 3 + (seed % 97))), 0);
    return () => clearTimeout(t);
  }, [award.palette, mode, w, h, artScale, seed]);

  useEffect(() => {
    if (art === undefined || !onReady) return;
    let done = false;
    const imgs = r.photo ? [r.photo] : [];
    Promise.all([document.fonts.ready, ...imgs.map(src => new Promise(res => { const i = new Image(); i.onload = i.onerror = res; i.src = src; }))])
      .then(() => requestAnimationFrame(() => { if (!done) onReady(); }));
    return () => { done = true; };
  }, [art, onReady, r.photo]);

  const sigs = EVENT.signatories;
  const style = useMemo(() => ({ width: w, height: h, ['--c-tc' as string]: pal.text, ['--c-solid' as string]: pal.solid }), [w, h, pal]);

  return (
    <div ref={ref} className={`card card-${format}`} style={style} data-ready={art !== undefined}>
      <div className="card-art" style={art ? { backgroundImage: `url(${art})` } : { background: cssFallback(award.palette) }} />
      <div className="card-shade" />
      <div className="card-in">
        <header className="card-top">
          <span className="card-mark"><i />{EVENT.brand}</span>
          <span className="card-no">No. {String(no).padStart(2, '0')} / {AWARDS.length}</span>
        </header>

        <div className="card-body">
          <p className="card-kick">{EVENT.edition} · Hall of Fame</p>
          <h1 className="card-title">{award.title}</h1>
          <div className="card-rule" />
          <p className="card-to">Awarded to</p>
          {r.photo ? <img className="card-photo" src={r.photo} alt={r.winner} /> : format === 'story' ? <div className="card-initials">{initials(r.winner)}</div> : null}
          <p className="card-name" style={{ fontSize: nameSize(r.winner, format) }}>{r.winner}</p>
          <p className="card-cite">{award.citation}</p>
        </div>

        <footer className="card-foot">
          {sigs.length > 0 && (
            <div className="card-sigs">
              {sigs.map((s, i) => <div key={i}><span className="line" /><b>{s.name}</b><span>{s.role}</span></div>)}
            </div>
          )}
          <div className="card-meta"><span>{EVENT.club}</span><span>{EVENT.date} · {EVENT.hashtag}</span></div>
        </footer>
      </div>
    </div>
  );
});
