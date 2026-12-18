import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Background } from '../components/Background';
import { QR } from '../components/QR';
import { SHOW, fmtTime } from '../content/show';
import { EVENT } from '../content/event';
import { backend, publicUrl, type Results } from '../lib/backend';
import { ReactionLayer } from './parts';
import { SceneView } from './scenes';
import './presenter.css';

const startIndex = () => Math.max(0, SHOW.findIndex(s => `#${s.id}` === location.hash));
const plannedStart = SHOW.reduce<number[]>((acc, _s, i) => (acc.push(i ? acc[i - 1] + SHOW[i - 1].seconds : 0), acc), []);
const plannedTotal = SHOW.reduce((t, s) => t + s.seconds, 0);

export default function Presenter() {
  const offline = useMemo(() => import.meta.env.VITE_ENTRY === 'present' || new URLSearchParams(location.search).has('offline'), []);
  const [live, setLive] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [pos, setPos] = useState({ i: startIndex(), step: 0 });
  const [menu, setMenu] = useState(false);
  const [timer, setTimer] = useState(false);
  const [auto, setAuto] = useState(false);
  const [results, setResults] = useState<Results | null>(null);
  const [audience, setAudience] = useState(0);
  const [t0, setT0] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const scene = SHOW[pos.i];

  // ---- live voting connection
  // Keeps checking until this browser is signed in as a presenter, so signing in at /admin
  // in another tab switches voting on here without a reload.
  useEffect(() => {
    if (offline || live) return;
    let alive = true;
    const check = () => backend.presenterReady().then(ok => {
      if (!alive) return;
      if (ok) { setLive(true); setNote(null); }
      else setNote('Phone voting is OFF on this screen. Sign in at /admin on this laptop first.');
    }).catch(() => alive && setNote('Phone voting is OFF: can’t reach the server. Check the internet connection.'));
    check();
    const iv = window.setInterval(check, 5000);
    addEventListener('focus', check);
    return () => { alive = false; clearInterval(iv); removeEventListener('focus', check); };
  }, [offline, live]);

  // ---- navigation
  const usable = useCallback((i: number) => !(SHOW[i].liveOnly && !live), [live]);
  const go = useCallback((i: number, step = 0) => {
    setPos({ i, step });
    if (i > 0) setT0(t => t ?? Date.now());
  }, []);
  const next = useCallback(() => {
    setPos(p => {
      if (p.step < SHOW[p.i].steps) return { i: p.i, step: p.step + 1 };
      let i = p.i + 1;
      while (i < SHOW.length && !usable(i)) i++;
      if (i >= SHOW.length) return p;
      setT0(t => t ?? Date.now());
      return { i, step: 0 };
    });
  }, [usable]);
  const back = useCallback(() => {
    setPos(p => {
      if (p.step > 0) return { i: p.i, step: p.step - 1 };
      let i = p.i - 1;
      while (i >= 0 && !usable(i)) i--;
      return i < 0 ? p : { i, step: SHOW[i].steps };
    });
  }, [usable]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (menu) { if (k === 'Escape' || k === 'm' || k === 'M') setMenu(false); return; }
      const onButton = (document.activeElement as HTMLElement | null)?.tagName === 'BUTTON';
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { if (onButton && (k === ' ' || k === 'Enter')) return; e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); back(); }
      else if (k === 'f' || k === 'F') toggleFullscreen();
      else if (k === 'm' || k === 'M') setMenu(true);
      else if (k === 't' || k === 'T') setTimer(v => !v);
      else if (k === 'a' || k === 'A') setAuto(v => !v);
      else if (k === 'Home') go(0);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [menu, next, back, go]);

  useEffect(() => { history.replaceState(null, '', `${location.pathname}${location.search}#${scene.id}`); }, [scene.id]);
  useEffect(() => {
    const onHash = () => { const i = SHOW.findIndex(s => `#${s.id}` === location.hash); if (i >= 0) setPos(p => (p.i === i ? p : { i, step: 0 })); };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  // Hall of Fame autoplay (press A).
  useEffect(() => {
    if (!auto || scene.kind !== 'hall') return;
    const iv = window.setInterval(next, 12000);
    return () => clearInterval(iv);
  }, [auto, scene.kind, next]);

  // ---- open/close phone votes as the show moves
  const activePoll = scene.poll && pos.step >= scene.poll.openFrom && pos.step < scene.poll.openUntil ? scene.poll : null;
  const sent = useRef('');
  useEffect(() => {
    if (!live) return;
    const key = `${activePoll?.id ?? '-'}|${scene.id}`;
    if (key === sent.current) return;
    let retry: number | undefined;
    let alive = true;
    const sync = () => {
      backend.setLive(activePoll ? { id: activePoll.id, kind: activePoll.kind, question: activePoll.question, options: activePoll.options, awardId: activePoll.awardId } : null, scene.id, scene.label)
        .then(() => { if (alive) { sent.current = key; setNote(null); clearInterval(retry); } })
        .catch(() => { if (!alive) return; setNote('Could not update phones. Retrying…'); retry ||= window.setInterval(sync, 3000); });
    };
    sync();
    return () => { alive = false; clearInterval(retry); };
  }, [live, activePoll, scene.id, scene.label]);

  useEffect(() => {
    setResults(null);
    if (!live || !scene.poll) return;
    return backend.onResults(scene.poll.id, setResults);
  }, [live, scene.poll]);

  useEffect(() => (live ? backend.onAudienceCount(setAudience) : undefined), [live]);
  const subscribeReactions = useCallback((cb: (e: string) => void) => (live ? backend.onReaction(cb) : () => {}), [live]);

  useEffect(() => {
    if (!timer) return;
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [timer]);

  const onStageClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    if (e.clientX < innerWidth * 0.28) back(); else next();
  };

  const progress = (i: number) => (i < pos.i ? 1 : i > pos.i ? 0 : (pos.step + 1) / (SHOW[i].steps + 1));
  const elapsed = t0 ? (now - t0) / 1000 : 0;
  const drift = elapsed - plannedStart[pos.i];

  return (
    <Background palette={scene.palette} mode={scene.bg}>
      <div className="present" style={{ ['--tc' as string]: `var(--tc-${scene.palette})` }}>
        <header className="top">
          <div className="prog">{SHOW.map((s, i) => <i key={s.id} className={!usable(i) ? 'skip' : ''}><b style={{ width: `${progress(i) * 100}%` }} /></i>)}</div>
          <div className="bar">
            <span className="mark">{EVENT.logoUrl ? <img className="present-logo" src={EVENT.logoUrl} alt={EVENT.logoAlt} /> : <><i />2026 Wrapped</>}</span>
            <div className="tools">
              {live ? <span className="live-dot" title="Live voting connected: number of phones joined">Live · {audience}</span>
                : !offline && <a className="off-dot" href="/admin" target="_blank" rel="noreferrer" title="Phone voting is off. Sign in at /admin, this screen switches on by itself.">Voting off · Sign in</a>}
              <button className="ib" aria-label="All scenes" onClick={() => setMenu(true)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
              <button className="ib" aria-label="Full screen" onClick={toggleFullscreen}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg></button>
            </div>
          </div>
        </header>

        <main className="stage" onClick={onStageClick}>
          <AnimatePresence mode="wait">
            <motion.section key={scene.id} className={`sc sc-${scene.kind}`} aria-label={scene.label}
              initial={{ opacity: 0, scale: 0.96, filter: 'blur(14px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 1.05, filter: 'blur(14px)' }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
              <SceneView scene={scene} step={pos.step} live={live} results={results} audience={audience} />
            </motion.section>
          </AnimatePresence>
        </main>

        <ReactionLayer subscribe={subscribeReactions} />

        <div className="nav"><span>Next</span><button className="nx" aria-label="Next" onClick={next}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button></div>

        <AnimatePresence>
          {live && activePoll && scene.kind !== 'join' && (
            <motion.aside className="qrc" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}>
              <QR value={publicUrl()} />
              <div><b>Vote now</b><span>{publicUrl().replace(/^https?:\/\//, '').replace(/\/$/, '')}</span></div>
            </motion.aside>
          )}
        </AnimatePresence>

        {pos.i === 0 && <p className="help">Tap right for next, left to go back · Clicker and arrow keys work · F full screen · T timer · M all scenes</p>}
        {note && <p className="note" onClick={() => setNote(null)}>{note}</p>}
        {timer && (
          <div className={`timer${drift > 60 ? ' late' : ''}`}>
            <b>{fmtTime(elapsed)}</b> of {fmtTime(plannedTotal)} · {t0 ? (Math.abs(drift) < 15 ? 'on time' : drift > 0 ? `${fmtTime(drift)} behind` : `${fmtTime(-drift)} ahead`) : 'starts on first Next'}
            {scene.kind === 'hall' && <> · autoplay {auto ? 'on' : 'off'} (A)</>}
          </div>
        )}

        {menu && (
          <nav className="menu" aria-label="All scenes" onClick={() => setMenu(false)}>
            <h2>Jump to a scene</h2>
            <ol>
              {SHOW.map((s, i) => (
                <li key={s.id}><button aria-current={i === pos.i} disabled={!usable(i)} onClick={() => go(i)}>{fmtTime(plannedStart[i])} · {s.label}</button></li>
              ))}
            </ol>
          </nav>
        )}
      </div>
    </Background>
  );
}

function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  } catch { /* not allowed */ }
}
