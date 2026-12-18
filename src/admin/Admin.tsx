import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EVENT } from '../content/event';
import { overrideCount, RESULTS } from '../content/results';
import { SHOW } from '../content/show';
import { backend, publicUrl, type Results } from '../lib/backend';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CategoryEditor } from './CategoryEditor';
import { EventEditor } from './EventEditor';
import { PhotoManager } from './PhotoManager';
import { ResultsEditor } from './ResultsEditor';
import './admin.css';

/** Presenter sign-in, live status, moderation and reset. */
export default function Admin() {
  const sb = (backend as unknown as { client?: SupabaseClient }).client;
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [who, setWho] = useState<string | null>(null);
  const [ready, setReady] = useState<boolean | null>(null);
  const [sessionState, setSessionState] = useState<'loading' | 'anonymous' | 'unauthorized' | 'authorized' | 'signed-out'>('loading');
  const [wishes, setWishes] = useState<Results | null>(null);

  const refresh = async () => {
    if (sb) {
      const { data: sessionData } = await sb.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        setWho(null);
        setSessionState('signed-out');
      } else if (user.is_anonymous) {
        setWho(null);
        setSessionState('anonymous');
      } else {
        setWho(user.email ?? null);
      }
    }
    const authorized = await backend.presenterReady();
    setReady(authorized);
    if (!authorized && sb) {
      const { data: sessionData } = await sb.auth.getSession();
      const user = sessionData.session?.user;
      if (user && !user.is_anonymous) setSessionState('unauthorized');
    } else if (authorized) {
      setSessionState('authorized');
    }
  };
  useEffect(() => {
    refresh();
    const sub = sb?.auth.onAuthStateChange(() => refresh());
    return () => sub?.data.subscription.unsubscribe();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => (ready ? backend.onResults('wishes', setWishes) : undefined), [ready]);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sb) return;
    if (who === null) await sb.auth.signOut();
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/admin`, shouldCreateUser: true } });
    setMsg(error ? error.message : `Check ${email} for a sign-in link, open it on this device.`);
  };

  const reset = async () => {
    if (!confirm('Clear every vote, word and wish? Do this after your rehearsal, not during the event.')) return;
    try {
      await backend.resetAll();
      setMsg('All votes, words and wishes cleared. Winners and photos are kept.');
    } catch (error) {
      setMsg(error instanceof Error ? `Could not clear: ${error.message}` : 'Could not clear votes.');
    }
  };

  const counts = SHOW.reduce<Record<string, number>>((m, s) => (s.poll ? ((m[s.poll.kind] = (m[s.poll.kind] || 0) + 1), m) : m), {});

  return (
    <main className="admin">
      <header><span className="mark"><i />{EVENT.brand} · Admin</span></header>
      <h1>Run the night</h1>

      <section>
        <h2>Presenter access</h2>
        {backend.mode === 'demo' ? (
          <p>Demo mode: no Supabase keys are set, so votes sync between tabs of this browser. Open the presenter in one tab and the phone page in a few others to rehearse.</p>
        ) : ready ? (
          <p className="ok">Signed in as {who}. This browser can run the presenter with live voting.</p>
        ) : sessionState === 'anonymous' ? (
          <p className="msg">This browser has only an anonymous session. Sign out and sign in with the presenter email before editing winners or categories.</p>
        ) : sessionState === 'unauthorized' ? (
          <p className="msg">Signed in as {who}, but this email is not in the admins table. Ask the site owner to add it before editing live winners or categories.</p>
        ) : (
          <form onSubmit={signIn}>
            <p>{who ? `Signed in as ${who}, but that email is not in the admins table.` : 'Sign in with a presenter email (listed in the admins table).'}</p>
            <label htmlFor="em">Email</label>
            <input id="em" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            <button className="pill-btn" type="submit">Email me a sign-in link</button>
          </form>
        )}
        {msg && <p className="msg" role="status">{msg}</p>}
        <div className="row">
          <Link className="pill-btn" to="/present">Open presenter</Link>
          <a className="pill-btn ghost" href={publicUrl()} target="_blank" rel="noreferrer">Open phone page</a>
          <Link className="pill-btn ghost" to="/hall">Award cards</Link>
          <Link className="pill-btn ghost" to="/results">Results</Link>
          {who && <button className="pill-btn ghost" onClick={() => sb?.auth.signOut()}>Sign out</button>}
        </div>
      </section>

      <section>
        <h2>Tonight’s live moments</h2>
        <p>{counts.choice ?? 0} phone votes, {counts.words ?? 0} word cloud and {counts.wishes ?? 0} wish wall open and close on their own as you move through the show. Phones join at <b>{publicUrl()}</b>.</p>
        <p>Winners and nominees: {overrideCount() ? `${overrideCount()} awards saved in this panel.` : RESULTS.generatedAt ? `from the form import (${RESULTS.responses} responses).` : 'not entered yet. Use Winners & nominees below.'}</p>
      </section>

      {ready && <EventEditor />}

      {ready && <CategoryEditor />}

      {ready && <ResultsEditor />}

      {ready && <PhotoManager />}

      {ready && (
        <section>
          <h2>2027 wishes ({wishes?.submissions ?? 0})</h2>
          <p>Hide anything that shouldn’t go on the big screen.</p>
          <ul className="wishes">
            {(wishes?.wishes ?? []).slice().reverse().map(w => (
              <li key={w.id}><span>{w.body}</span><button className="pill-btn ghost" onClick={() => backend.hideSubmission(w.id).catch(e => setMsg(`Could not hide: ${(e as Error).message}`))}>Hide</button></li>
            ))}
          </ul>
        </section>
      )}

      {ready && (
        <section>
          <h2>After the rehearsal</h2>
          <button className="pill-btn danger" onClick={reset}>Clear all votes</button>
        </section>
      )}
    </main>
  );
}
