import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AWARDS } from '../content/awards';
import { EVENT } from '../content/event';
import { resultFor } from '../content/results';
import { AwardCard } from './AwardCard';
import './pages.css';

const SCALE = 0.25;

/** Every award card, searchable by name or award. */
export default function Hall() {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return AWARDS.filter(a => !s || a.title.toLowerCase().includes(s) || resultFor(a.id).winner.toLowerCase().includes(s));
  }, [q]);
  return (
    <main className="cards">
      <header className="cards-top"><span className="mark"><i />{EVENT.brand}</span></header>
      <h1 className="hall-h">{EVENT.edition}: Hall of Fame</h1>
      <p className="soft">{AWARDS.length} awards, nominated by the club. Find your card and download it.</p>
      <label className="search"><span className="sr">Search by name or award</span><input type="search" placeholder="Search by name or award" value={q} onChange={e => setQ(e.target.value)} /></label>
      <ul className="hall-grid">
        {list.map((a, i) => (
          <motion.li key={a.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }}>
            <Link to={`/card/${a.id}`} aria-label={`${a.title}: ${resultFor(a.id).winner}`}>
              <div className="thumb" style={{ width: 1080 * SCALE, height: 1350 * SCALE }}>
                <div style={{ transform: `scale(${SCALE})`, transformOrigin: '0 0' }}><AwardCard award={a} format="post" artScale={0.3} /></div>
              </div>
            </Link>
          </motion.li>
        ))}
      </ul>
      {!list.length && <p className="soft">No card matches “{q}”.</p>}
    </main>
  );
}
