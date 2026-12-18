import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AWARDS } from '../content/awards';
import { EVENT } from '../content/event';
import { resultFor, topThree } from '../content/results';
import type { Scene } from '../content/show';
import { useBackground } from '../components/Background';
import { CountUp } from '../components/CountUp';
import { Kinetic, Rise } from '../components/Kinetic';
import { QR } from '../components/QR';
import { backend, publicUrl, type Results } from '../lib/backend';
import { burst } from '../lib/confetti';
import { Avatar, Face, Pack, ShuffleName, VoteBars } from './parts';

export interface SceneProps {
  scene: Scene;
  step: number;
  live: boolean;
  results: Results | null;
  audience: number;
}

const ease = [0.16, 1, 0.3, 1] as const;
const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const awardNo = (id: string) => String(AWARDS.findIndex(a => a.id === id) + 1).padStart(2, '0');

/** Run `fn` once each time `step` reaches `at` (going forward). */
function useOnStep(step: number, at: number, fn: () => void) {
  const prev = useRef(step);
  useEffect(() => {
    if (step === at && prev.current < at) fn();
    prev.current = step;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, at]);
}

function useCelebrate() {
  const bg = useBackground();
  return (power: 1 | 2 | 3 = 1, delay = 450) => window.setTimeout(() => { burst(power); bg.pulse(power === 3 ? 0.7 : 0.45); }, delay);
}

export function SceneView(p: SceneProps) {
  switch (p.scene.kind) {
    case 'intro': return <Intro {...p} />;
    case 'title': return <Title />;
    case 'rules': return <Rules {...p} />;
    case 'join': return <Join {...p} />;
    case 'divider': return <Divider {...p} />;
    case 'stat': return <Stat {...p} />;
    case 'headline': return <Headline {...p} />;
    case 'reveal': return <Reveal {...p} />;
    case 'live': return <LiveAward {...p} />;
    case 'hall': return <Hall {...p} />;
    case 'words': return <Words {...p} />;
    case 'wishes': return <Wishes {...p} />;
    case 'photo': return <Photo {...p} />;
    case 'closing': return <Closing {...p} />;
  }
}

/* ------------------------------------------------------------ opening */
function Intro({ scene }: SceneProps) {
  return (
    <motion.h1 className="d h2 intro" initial={{ opacity: 0.06, filter: 'blur(10px)', scale: 0.96 }} animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }} transition={{ duration: 2.8, ease: 'easeOut' }}>
      {scene.text?.title}
    </motion.h1>
  );
}

function Title() {
  return (
    <>
      {EVENT.logoUrl && <Rise className="brand-logo"><img src={EVENT.logoUrl} alt={EVENT.logoAlt} /></Rise>}
      <Rise className="kick">{EVENT.club} presents</Rise>
      <Kinetic as="h1" className="d mega" text="2026" delay={0.15} />
      <Kinetic as="h1" className="d h1 ink" text="Wrapped" delay={0.45} />
      <Rise className="d h3 ink" delay={0.9} style={{ fontWeight: 600 }}>{EVENT.edition}</Rise>
      <Rise className="p" delay={1.2}>{EVENT.tagline}</Rise>
    </>
  );
}

function Rules({ step }: SceneProps) {
  const lines = EVENT.ruleLines;
  return (
    <>
      <Rise className="kick">{EVENT.rulesTitle}</Rise>
      <div className="rules">
        {lines.map((l, i) => step > i && <Kinetic key={l} as="h2" className={`d h1${i < 2 ? ' ink' : ''}`} text={l} />)}
      </div>
    </>
  );
}

function Join({ scene, live, results, audience }: SceneProps) {
  const url = publicUrl();
  return (
    <div className="joinw">
      <motion.div className="qrbig" initial={{ opacity: 0, scale: 0.8, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1, ease }}>
        <QR value={url} label="QR code to join the vote" />
      </motion.div>
      <div className="tx">
        <Rise className="kick">{EVENT.joinKick}</Rise>
        <Kinetic text={EVENT.joinTitle} className="d h2 ink" delay={0.1} />
        <Rise className="url" delay={0.35}>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</Rise>
        <motion.p className="joined" key={audience} initial={{ scale: 1.15 }} animate={{ scale: 1 }}>{audience === 1 ? '1 person in' : `${audience} people in`}</motion.p>
        {live && scene.poll && <><p className="kick">{scene.poll.question}</p><VoteBars options={scene.poll.options} results={results} /></>}
      </div>
    </div>
  );
}

function Divider({ scene, step }: SceneProps) {
  const isAwards = scene.id === 'awards';
  const celebrate = useCelebrate();
  useOnStep(step, 1, () => isAwards && celebrate(2, 650));
  if (isAwards && step === 0) return <Pack ripped={false} title="Your 2026|Awards" side="Kitante award pack" no={`#1–${AWARDS.length}`} />;
  return (
    <>
      {isAwards && <div className="pack-ghost"><Pack ripped title="Your 2026|Awards" side="Kitante award pack" no={`#1–${AWARDS.length}`} /></div>}
      <Rise className="kick" delay={isAwards ? 0.5 : 0}>{scene.text?.kicker}</Rise>
      <Kinetic as="h1" className="d h1 ink" text={scene.text?.title ?? scene.label} delay={isAwards ? 0.55 : 0.1} />
      <Rise className="p" delay={isAwards ? 1 : 0.6}>{scene.text?.sub}</Rise>
    </>
  );
}

function Stat({ scene }: SceneProps) {
  const st = scene.stat!;
  return (
    <>
      <Kinetic as="p" className="d h3" text={st.top} />
      <motion.p className="stat" initial={{ opacity: 0, scale: 0.7, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 1.1, delay: 0.2, ease }}>
        {st.value === null ? '[X]' : <CountUp to={st.value} />}
      </motion.p>
      <Rise className="d h3 ink" delay={0.5} style={{ fontWeight: 700 }}>{st.unit}</Rise>
      <Rise className="p" delay={0.8}>{st.caption}</Rise>
    </>
  );
}

/* ------------------------------------------------------------ awards */
function AwardHead({ scene, kind }: { scene: Scene; kind: string }) {
  const a = scene.award!;
  return (
    <>
      <Rise className="kick">Award {awardNo(a.id)} · {kind}</Rise>
      <Kinetic text={a.id === 'behind-the-scenes' ? 'Behind-the-Scenes|Hero' : a.title} className={`d h2 ink${a.title.length > 26 ? ' award-title-long' : ''}`} delay={0.1} />
      <Rise className="p" delay={0.45}>{a.blurb}</Rise>
    </>
  );
}

function Headline({ scene, step, live, results }: SceneProps) {
  const a = scene.award!;
  const res = resultFor(a.id);
  const [first, second, third] = topThree(a.id);
  const s1 = a.pack ? 4 : 3;
  const celebrate = useCelebrate();
  const bg = useBackground();
  useOnStep(step, 1, () => bg.pulse(0.25));
  useOnStep(step, 2, () => bg.pulse(0.3));
  useOnStep(step, s1, () => celebrate(a.pack ? 3 : 2, a.pack ? 900 : 350));
  const count = (n: string) => res.nominees.find(x => x.name === n)?.count ?? 0;
  const rows = [{ n: 1, name: first, at: s1 }, { n: 2, name: second, at: 2 }, { n: 3, name: third, at: 1 }];
  const predict = live && scene.poll;
  const called = predict && results && results.total > 0 && step >= s1 ? Math.round(((results.counts[first] ?? 0) * 100) / results.total) : null;
  return (
    <>
      <div className="two">
        <div className="tx">
          <AwardHead scene={scene} kind="Top 3" />
          {step === 0 && predict ? (
            <Rise as="div" delay={0.6} className="predict"><p className="kick">Who takes #1? Predict it on your phone.</p><VoteBars options={scene.poll!.options} results={results} /></Rise>
          ) : (
            <Rise className="p q" delay={0.6}>{a.line}</Rise>
          )}
        </div>
        <div>
          <ol className="list">
            {rows.map(r => (
              <motion.li key={r.n} className={`row${r.n === 1 ? ' one' : ''}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + r.n * 0.1, duration: 0.8, ease }}>
                <span className="rk">{r.n}</span>
                <span className="nmw">
                  <AnimatePresence mode="wait" initial={false}>
                    {step >= r.at ? (
                      <motion.span key="name" className="nm" initial={{ y: '70%', opacity: 0, filter: 'blur(8px)' }} animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }} transition={{ duration: 0.8, ease }}>
                        <b><Face name={r.name} />{r.name}</b>
                        {count(r.name) > 0 && <small>{count(r.name)} nominations</small>}
                      </motion.span>
                    ) : (
                      <motion.span key="dots" className="dots" exit={{ opacity: 0, y: '-60%' }}>· · ·</motion.span>
                    )}
                  </AnimatePresence>
                </span>
                {r.n === 1 && step >= r.at && <span className="eq"><i /><i /><i /></span>}
              </motion.li>
            ))}
          </ol>
          {called !== null && <Rise className="called" delay={1}>{`${called}% of you called it (${n(results!.total, 'prediction')}).`}</Rise>}
        </div>
      </div>
      {a.pack && step >= 3 && (
        <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="packw">
            <Pack ripped={step >= 4} title={a.title.replace('The ', '').replace(' of ', '|of ')} side="Final award" no={`#${awardNo(a.id)}`} />
            {step >= 4 && (
              <motion.div className="holo-card" initial={{ opacity: 0, scale: 0.5, rotate: -10 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ delay: 0.55, type: 'spring', stiffness: 120, damping: 12 }}>
                <Avatar name={first} photo={res.photo} />
                <span className="wl">{a.title} · 2026</span>
                <b className="wn">{first}</b>
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </>
  );
}

const nameScale = (n: string) => (n.length > 30 ? 0.55 : n.length > 22 ? 0.66 : n.length > 15 ? 0.8 : 0.95);

function FlipCard({ flipped, name, photo, label, front = 'Tap to reveal', tie = false }: { flipped: boolean; name: string; photo?: string | null; label: string; front?: string; tie?: boolean }) {
  return (
    <div className="flip">
      <motion.div className="fi" animate={{ rotateY: flipped ? 180 : 0, scale: flipped ? [1, 1.06, 1] : 1 }} transition={{ duration: 1.1, ease: [0.2, 0.9, 0.2, 1] }}>
        <div className="ff holo-foil"><span className="qm">?</span><span className="ft">{front}</span></div>
        <div className="fb">{tie ? <div className="av tie"><span>TIE</span></div> : <Avatar name={name} photo={photo} />}<span className="wl">{label}</span><b className="wn" style={{ fontSize: `calc(var(--h3) * ${nameScale(name)})` }}>{name}</b></div>
      </motion.div>
    </div>
  );
}

function Reveal({ scene, step }: SceneProps) {
  const a = scene.award!;
  const r = resultFor(a.id);
  const celebrate = useCelebrate();
  useOnStep(step, 1, () => celebrate(1, 600));
  const others = r.nominees.map(n => n.name).filter(n => n !== r.winner).slice(0, 3);
  const mine = r.nominees.find(n => n.name === r.winner)?.count ?? 0;
  return (
    <div className="two">
      <div className="tx">
        <AwardHead scene={scene} kind={r.tie ? 'Tie-breaker' : 'The winner is'} />
        <Rise className="p q" delay={0.6}>{a.line}</Rise>
        {step >= 1 && (mine > 0 || others.length > 0) && (
          <Rise className="kick" delay={1.1}>{[mine > 0 ? `${mine} nominations` : '', others.length ? `Also nominated: ${others.join(', ')}` : ''].filter(Boolean).join(' · ')}</Rise>
        )}
      </div>
      <FlipCard flipped={step >= 1} name={r.winner} photo={r.photo} label="Winner" />
    </div>
  );
}

function LiveAward({ scene, step, live, results }: SceneProps) {
  const a = scene.award!;
  const opts = scene.poll!.options;
  const celebrate = useCelebrate();
  useOnStep(step, 1, () => celebrate(2, 600));
  const form = resultFor(a.id);
  let winner = form.winner, summary = '', tie = false;
  if (live && results && results.total > 0) {
    const top = Math.max(...opts.map(o => results.counts[o] ?? 0));
    const best = opts.filter(o => (results.counts[o] ?? 0) === top);
    tie = best.length > 1;
    winner = best.join(' & ');
    summary = tie ? `It’s a tie! ${n(results.total, 'vote')}. Make some noise for your favourite.` : `${Math.round((top * 100) / results.total)}% of ${n(results.total, 'vote')}.`;
  }
  return (
    <div className="two">
      <div className="tx">
        <AwardHead scene={scene} kind="Live vote · You decide" />
        {step === 0 && live ? (
          <Rise as="div" delay={0.6} className="predict"><p className="kick">Vote on your phone. Voting closes when the card flips.</p><VoteBars options={opts} results={results} big /></Rise>
        ) : (
          <Rise className="p q" delay={0.6}>{summary || a.line}</Rise>
        )}
      </div>
      <FlipCard flipped={step >= 1} name={winner} photo={winner === form.winner ? form.photo : null} tie={tie} label={tie ? 'People’s Choice · tie' : 'People’s Choice'} front="The room decides" />
    </div>
  );
}

function Hall({ scene, step }: SceneProps) {
  const awards = scene.awards!;
  const a = awards[Math.min(step, awards.length - 1)];
  const r = resultFor(a.id);
  const bg = useBackground();
  const pool = useMemo(() => {
    const names = new Set<string>();
    for (const x of AWARDS) for (const n of resultFor(x.id).nominees) names.add(n.name);
    const list = [...names].filter(n => n !== r.winner).sort(() => Math.random() - 0.5).slice(0, 14);
    return list.length ? list : ['· · ·'];
  }, [r.winner]);
  const [landed, setLanded] = useState(false);
  useEffect(() => setLanded(false), [a.id]);
  return (
    <AnimatePresence mode="wait">
      <motion.div key={a.id} className="hall" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.06, filter: 'blur(10px)' }} transition={{ duration: 0.45, ease }}>
        <Rise className="kick">Hall of Fame · {step + 1} of {awards.length}</Rise>
        <Kinetic text={a.title} className="d h2" delay={0.05} />
        <Rise className="p" delay={0.3}>{a.blurb}</Rise>
        <AnimatePresence>{landed && <motion.div className="hall-face" initial={{ scale: 0, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: -3, opacity: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 12 }}><Face name={r.winner} className="" /></motion.div>}</AnimatePresence>
        <ShuffleName className="d hall-name" pool={pool} final={r.winner} onLand={() => { setLanded(true); burst(1, { y: 0.7 }); bg.pulse(0.35); }} />
        <motion.p className="p q" initial={{ opacity: 0 }} animate={{ opacity: landed ? 1 : 0 }} transition={{ duration: 0.6 }}>{a.line}</motion.p>
      </motion.div>
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------ crowd */
const CLOUD = ['#FF2D95', '#A3E635', '#38BDF8', '#FBBF24', '#c4b5fd', '#f6f3ee'];
const hash = (t: string) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** "CHAOS" or "chaos" both show as "Chaos"; mixed case is kept as typed. */
const niceWord = (w: string) => (w === w.toUpperCase() || w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w);

function Words({ results }: SceneProps) {
  const words = results?.words ?? [];
  const max = Math.max(1, ...words.map(w => w.n));
  return (
    <>
      <Rise className="kick">Crowd break · Send up to {EVENT.words.perPerson} words on your phone</Rise>
      <Kinetic text={EVENT.words.title} className="d h2 ink" />
      <div className="cloud">
        <AnimatePresence>
          {words.slice(0, 45).map((w, i) => (
            <motion.span key={w.w.toLowerCase()} layout initial={{ opacity: 0, scale: 0.2 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 14 }}
              style={{ color: CLOUD[hash(w.w.toLowerCase()) % CLOUD.length], fontSize: `calc(var(--h2) * ${(0.38 + 0.62 * Math.sqrt(w.n / max)).toFixed(2)})`, order: i }}>
              {niceWord(w.w)}
            </motion.span>
          ))}
        </AnimatePresence>
      </div>
      <p className="kick">{n(results?.submissions ?? 0, 'word')} so far</p>
    </>
  );
}

function Wishes({ results }: SceneProps) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const list = (results?.wishes ?? []).filter(w => !hidden.has(w.id)).slice(-24);
  return (
    <>
      <Rise className="kick">The finale · Send one wish on your phone</Rise>
      <Kinetic text={EVENT.wishes.title} className="d h2 ink" />
      <div className="wall">
        <AnimatePresence>
          {list.map(w => (
            <motion.button key={w.id} className="wish" layout initial={{ opacity: 0, scale: 0.4, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: 'spring', stiffness: 160, damping: 15 }}
              title="Click to hide this wish" onClick={e => { e.stopPropagation(); setHidden(s => new Set(s).add(w.id)); backend.hideSubmission(w.id); }}>
              {w.body}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
      <p className="kick">{n(results?.submissions ?? 0, 'wish', 'wishes')} loaded · click a wish to hide it</p>
    </>
  );
}

/* ------------------------------------------------------------ closing */
function Photo({ step }: SceneProps) {
  const poses = EVENT.photoPoses;
  return (
    <div className="two">
      <div className="tx">
        <Rise className="kick">{EVENT.photoKick}</Rise>
        <Kinetic text={EVENT.photoTitle} className="d h2 ink" />
        <ol className="poses">
          {poses.map((p, i) => step > i && <motion.li key={p} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease }}><b>{i + 1}</b>{p}</motion.li>)}
        </ol>
      </div>
      <motion.div className="story" initial={{ opacity: 0, y: 60, rotate: 6 }} animate={{ opacity: 1, y: 0, rotate: -2 }} transition={{ duration: 1.1, ease }}>
        <span>My 2026 Wrapped</span>
        <div><b>{EVENT.club}</b><br /><br /><span>Top genre: Pure chaos</span></div>
        <b style={{ color: '#fff' }}>Wrapped.</b>
      </motion.div>
    </div>
  );
}

function Closing({ live }: SceneProps) {
  const [wishes, setWishes] = useState(0);
  const [aud, setAud] = useState(0);
  useEffect(() => { if (live) backend.fetchResults('wishes').then(r => setWishes(r.submissions)).catch(() => {}); }, [live]);
  useEffect(() => (live ? backend.onAudienceCount(setAud) : undefined), [live]);
  useEffect(() => { const t = window.setTimeout(() => burst(3), 1400); return () => clearTimeout(t); }, []);
  const pct = live && wishes ? Math.min(100, Math.max(3, Math.round((wishes * 100) / Math.max(1, aud)))) : 3;
  return (
    <>
      <Rise className="kick">Thank you, {EVENT.club}</Rise>
      <Kinetic text={`2026: ${EVENT.showName}.`} className="d h2 ink" delay={0.1} />
      <Kinetic text="2027: Loading…" className="d h2" delay={0.5} />
      {EVENT.logoUrl && <motion.img className="closing-logo" src={EVENT.logoUrl} alt={EVENT.logoAlt} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4, duration: 0.8 }} />}
      <div className="load"><motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: 1.6, duration: 1.8, ease }} /></div>
      <Rise className="p" delay={1.9}>{live && wishes ? `${n(wishes, 'wish', 'wishes')} loaded. 2027 is ${pct}% ready. ` : ''}Make the rest screenshot-worthy. Good night, Kitante!</Rise>
    </>
  );
}
