import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Background } from '../components/Background';
import { EVENT } from '../content/event';
import type { PaletteName } from '../content/awards';
import { awardById } from '../content/awards';
import { backend, type LiveState, type MyAnswers, type SubmitStatus } from '../lib/backend';
import './vote.css';

const ease = [0.16, 1, 0.3, 1] as const;
const buzz = () => { try { navigator.vibrate?.(18); } catch { /* not supported */ } };

/** The phone app members open from the QR code. */
export function VoteApp() {
  const [status, setStatus] = useState<'connecting' | 'ready' | 'error'>('connecting');
  const [online, setOnline] = useState(navigator.onLine);
  const [live, setLive] = useState<LiveState>({ poll: null, sceneLabel: null });
  const [mine, setMine] = useState<MyAnswers>({ choice: null, bodies: [] });
  const [note, setNote] = useState('');
  const [closedFlash, setClosedFlash] = useState(false);
  const [connectAttempt, setConnectAttempt] = useState(0);
  const lastPoll = useRef<string | null>(null);

  useEffect(() => {
    const markOnline = () => setOnline(true);
    const markOffline = () => setOnline(false);
    addEventListener('online', markOnline);
    addEventListener('offline', markOffline);
    return () => {
      removeEventListener('online', markOnline);
      removeEventListener('offline', markOffline);
    };
  }, []);

  useEffect(() => {
    let unsub = () => {};
    setStatus('connecting');
    backend.joinAudience()
      .then(() => { setStatus('ready'); unsub = backend.onLive(setLive); })
      .catch(() => setStatus('error'));
    return () => unsub();
  }, [connectAttempt]);

  const poll = live.poll;
  useEffect(() => {
    setNote('');
    if (poll) {
      lastPoll.current = poll.id;
      setClosedFlash(false);
      backend.myAnswers(poll.id).then(setMine).catch(() => {});
    } else if (lastPoll.current) {
      lastPoll.current = null;
      setClosedFlash(true);
      const t = window.setTimeout(() => setClosedFlash(false), 6000);
      return () => clearTimeout(t);
    }
  }, [poll?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const palette: PaletteName = (poll?.awardId && awardById(poll.awardId)?.palette) || (poll?.kind === 'words' ? 'ocean' : poll?.kind === 'wishes' ? 'lime' : 'violet');

  const vote = async (choice: string) => {
    if (!poll) return;
    const before = mine.choice;
    setMine(m => ({ ...m, choice }));
    buzz();
    const ok = await backend.vote(poll.id, choice).catch(() => false);
    if (!ok) setMine(m => ({ ...m, choice: before }));
    setNote(ok ? 'Locked in. You can change it until voting closes.' : navigator.onLine === false ? 'No signal. Try again.' : 'That vote didn’t go through. Voting may have closed.');
  };

  const send = async (body: string) => {
    if (!poll) return false;
    const r: SubmitStatus = await backend.submit(poll.id, body);
    const msgs: Record<SubmitStatus, string> = { ok: poll.kind === 'wishes' ? 'Sent. Watch for it on the screen.' : 'Sent. Watch the screen.', limit: `That’s your ${EVENT.words.perPerson} words. Legend.`, empty: 'Try different words.', closed: 'Voting just closed.', error: 'That didn’t send. Try again.' };
    setNote(msgs[r]);
    if (r === 'ok') { buzz(); backend.myAnswers(poll.id).then(setMine).catch(() => {}); }
    return r === 'ok';
  };

  return (
    <Background palette={palette} mode={poll ? 'glow' : 'ripple'} lowPower>
      <div className="vote" style={{ ['--tc' as string]: `var(--tc-${palette})` }}>
        <header><span className="mark"><i />{EVENT.brand}</span><span className="st">{!online ? 'Offline' : status === 'ready' ? 'Live' : status === 'error' ? 'Offline' : 'Connecting…'}</span></header>
        <AnimatePresence mode="wait">
          {status === 'error' ? (
            <View key="err">
              <h1>Can’t connect.</h1>
              <p className="soft">Check your signal or switch to mobile data.</p>
              <button className="go" type="button" onClick={() => setConnectAttempt(v => v + 1)}>Try again</button>
            </View>
          ) : poll?.kind === 'choice' ? (
            <View key={poll.id}>
              <p className="kick">Vote now</p>
              <h1>{poll.question}</h1>
              <div className="opts">
                {poll.options.map((o, i) => (
                  <motion.button key={o} className={`opt${mine.choice === o ? ' sel' : ''}`} onClick={() => vote(o)} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.06, ease }} whileTap={{ scale: 0.97 }}>
                    <span>{o}</span>{mine.choice === o && <small>Your pick</small>}
                  </motion.button>
                ))}
              </div>
              <p className="note">{note || (mine.choice ? 'Locked in. You can change it until voting closes.' : 'Tap one.')}</p>
            </View>
          ) : poll ? (
            <TextView key={poll.id} kind={poll.kind} question={poll.question} mine={mine.bodies} note={note} onSend={send} />
          ) : (
            <View key={closedFlash ? 'closed' : 'wait'}>
              <motion.div className="pulse" aria-hidden="true" />
              <h1>{closedFlash ? 'Voting closed.' : 'You’re in.'}</h1>
              <p className="soft">{closedFlash ? 'Look up. The screen has your answer.' : 'Eyes on the screen. Votes pop up right here when it’s time. Keep this page open.'}</p>
              {live.sceneLabel && <p className="now">Now on stage<b>{live.sceneLabel}</b></p>}
            </View>
          )}
        </AnimatePresence>
        <ReactBar />
      </div>
    </Background>
  );
}

function View({ children }: { children: React.ReactNode }) {
  return (
    <motion.section className="view" initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -16, filter: 'blur(8px)' }} transition={{ duration: 0.5, ease }} aria-live="polite">
      {children}
    </motion.section>
  );
}

function TextView({ kind, question, mine, note, onSend }: { kind: string; question: string; mine: string[]; note: string; onSend: (b: string) => Promise<boolean> }) {
  const wish = kind === 'wishes';
  const [val, setVal] = useState('');
  const full = !wish && mine.length >= EVENT.words.perPerson;
  return (
    <View>
      <p className="kick">{wish ? 'Send one wish' : `Up to ${EVENT.words.perPerson} words`}</p>
      <h1>{question}</h1>
      <form onSubmit={async e => { e.preventDefault(); if (!val.trim()) return; if (await onSend(val) && !wish) setVal(''); }}>
        <label htmlFor="ans" className="soft">{wish ? 'What do you want from Kitante in 2027?' : 'One word. Make it count.'}</label>
        {wish ? <textarea id="ans" maxLength={90} value={val} onChange={e => setVal(e.target.value)} /> : <input id="ans" maxLength={24} value={val} onChange={e => setVal(e.target.value)} enterKeyHint="send" autoComplete="off" disabled={full} />}
        <button className="go" type="submit" disabled={full || !val.trim()}>{wish && mine.length ? 'Update my wish' : 'Send'}</button>
      </form>
      {mine.length > 0 && <div className="mine">{mine.map((m, i) => <span key={i}>{m}</span>)}</div>}
      <p className="note">{note}</p>
    </View>
  );
}

function ReactBar() {
  const last = useRef(0);
  const [pop, setPop] = useState<{ id: number; e: string } | null>(null);
  return (
    <nav className="reactbar" aria-label="Send a reaction to the screen">
      {EVENT.reactions.map(e => (
        <motion.button key={e} whileTap={{ scale: 1.35 }} aria-label={`React ${e}`} onClick={() => {
          const now = Date.now();
          if (now - last.current < 350) return;
          last.current = now;
          backend.react(e);
          buzz();
          setPop({ id: now, e });
        }}>{e}</motion.button>
      ))}
      <AnimatePresence>
        {pop && <motion.span key={pop.id} className="pop" initial={{ opacity: 1, y: 0, scale: 0.8 }} animate={{ opacity: 0, y: -90, scale: 1.4 }} transition={{ duration: 0.9 }} onAnimationComplete={() => setPop(null)}>{pop.e}</motion.span>}
      </AnimatePresence>
    </nav>
  );
}
