import { toPng } from 'html-to-image';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AWARDS, awardById } from '../content/awards';
import { EVENT } from '../content/event';
import { resultFor } from '../content/results';
import { AwardCard, CARD_SIZE, type CardFormat } from './AwardCard';
import './pages.css';

const base = (import.meta.env.VITE_CARDS_BASE_URL as string | undefined)?.replace(/\/+$/, '');
const fileName = (id: string, f: CardFormat) => `kitante-wrapped-2026-${id}-${f}.png`;

/** One winner's card, with print-quality downloads (2160 px wide). */
export default function CardPage() {
  const { id = '' } = useParams();
  const award = awardById(id);
  const [fmt, setFmt] = useState<CardFormat>('story');
  const [busy, setBusy] = useState(false);
  const [scale, setScale] = useState(0.3);
  const exportRef = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fit = () => {
      const { w, h } = CARD_SIZE[fmt];
      const box = wrap.current?.clientWidth ?? 360;
      setScale(Math.min(box / w, (innerHeight * 0.72) / h));
    };
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [fmt]);

  if (!award) return <main className="cards"><p>That award doesn’t exist. <Link to="/hall">See all cards</Link></p></main>;
  const r = resultFor(award.id);
  const i = AWARDS.indexOf(award);
  const prev = AWARDS[(i - 1 + AWARDS.length) % AWARDS.length], next = AWARDS[(i + 1) % AWARDS.length];

  const exportPng = async (): Promise<Blob | null> => {
    if (!exportRef.current) return null;
    await document.fonts.ready;
    const { w, h } = CARD_SIZE[fmt];
    const url = await toPng(exportRef.current, { width: w, height: h, pixelRatio: 2, cacheBust: true });
    return (await fetch(url)).blob();
  };

  const download = async () => {
    if (base) { window.open(`${base}/${award.id}-${fmt}.png`, '_blank'); return; }
    setBusy(true);
    try {
      const blob = await exportPng();
      if (!blob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName(award.id, fmt);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } finally { setBusy(false); }
  };

  const share = async () => {
    setBusy(true);
    try {
      const blob = base ? await (await fetch(`${base}/${award.id}-${fmt}.png`)).blob() : await exportPng();
      if (!blob) return;
      const file = new File([blob], fileName(award.id, fmt), { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `${award.title} · ${EVENT.brand}`, text: `${r.winner}: ${award.title}. ${EVENT.hashtag}` });
      else await download();
    } catch { /* cancelled */ } finally { setBusy(false); }
  };

  const { w, h } = CARD_SIZE[fmt];
  return (
    <main className="cards">
      <header className="cards-top"><Link to="/hall" className="mark"><i />2026 Wrapped: Kitante Edition</Link></header>
      <div className="card-page">
        <div className="card-preview" ref={wrap}>
          <motion.div key={fmt} style={{ width: w * scale, height: h * scale }} initial={{ opacity: 0, y: 30, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: '0 0' }}><AwardCard award={award} format={fmt} /></div>
          </motion.div>
        </div>
        <div className="card-side">
          <p className="kick">Award {String(i + 1).padStart(2, '0')} of {AWARDS.length}</p>
          <h1>{r.winner}</h1>
          <p className="soft">{award.title}. {award.citation}</p>
          <div className="seg" role="radiogroup" aria-label="Card size">
            {(['story', 'post'] as CardFormat[]).map(f => (
              <button key={f} role="radio" aria-checked={fmt === f} onClick={() => setFmt(f)}>{f === 'story' ? 'Story · 9:16' : 'Post · 4:5'}</button>
            ))}
          </div>
          <div className="row">
            <button className="pill-btn" onClick={download} disabled={busy}>{busy ? 'Preparing…' : 'Download PNG'}</button>
            <button className="pill-btn ghost" onClick={share} disabled={busy}>Share</button>
          </div>
          <p className="soft small">{CARD_SIZE[fmt].w * 2} × {CARD_SIZE[fmt].h * 2} px, sharp enough to print.</p>
          <nav className="row small"><Link to={`/card/${prev.id}`}>← {prev.title}</Link><Link to={`/card/${next.id}`}>{next.title} →</Link></nav>
        </div>
      </div>
      {/* Full-size copy used for the in-browser export. */}
      <div className="offstage" aria-hidden="true"><AwardCard ref={exportRef} award={award} format={fmt} /></div>
    </main>
  );
}
