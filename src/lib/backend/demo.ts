/**
 * Demo backend: no server. State lives in localStorage and syncs between tabs of one
 * browser with BroadcastChannel. Open /present in one tab and / in a few others
 * (each tab is a separate "phone") to rehearse the whole night offline.
 */
import type { Backend, LivePoll, LiveState, MyAnswers, PollRecord, Results, SubmitStatus } from './types';
import { emptyResults } from './types';

interface Store {
  live: LiveState;
  polls: Record<string, LivePoll & { open: boolean }>;
  votes: Record<string, Record<string, string>>;
  subs: Record<string, { id: string; voter: string; body: string; hidden: boolean; at: number }[]>;
}

const KEY = 'kw-demo-store';
const PHOTOS = 'kw-demo-photos';
const RESULTS_KEY = 'kw-demo-results';
const ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('kw-demo') : null;
const listeners = new Set<(m: { t: string; [k: string]: unknown }) => void>();
ch?.addEventListener('message', e => listeners.forEach(l => l(e.data)));
const post = (m: { t: string; [k: string]: unknown }) => { ch?.postMessage(m); listeners.forEach(l => l(m)); };

function load(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '');
    if (s && s.live) return s;
  } catch { /* fresh */ }
  return { live: { poll: null, sceneLabel: null }, polls: {}, votes: {}, subs: {} };
}
function save(s: Store) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
  post({ t: 'sync' });
}

const voterId = (() => {
  let id = '';
  try { id = sessionStorage.getItem('kw-demo-voter') || ''; } catch { /* ignore */ }
  if (!id) {
    id = Math.random().toString(36).slice(2, 12);
    try { sessionStorage.setItem('kw-demo-voter', id); } catch { /* ignore */ }
  }
  return id;
})();

function results(s: Store, pollId: string): Results {
  const r = emptyResults(pollId);
  for (const c of Object.values(s.votes[pollId] || {})) { r.counts[c] = (r.counts[c] || 0) + 1; r.total++; }
  const subs = (s.subs[pollId] || []).filter(x => !x.hidden);
  const m = new Map<string, { w: string; n: number }>();
  for (const x of subs) {
    const k = x.body.toLowerCase();
    if (!m.has(k)) m.set(k, { w: x.body, n: 0 });
    m.get(k)!.n++;
  }
  r.words = [...m.values()].sort((a, b) => b.n - a.n).slice(0, 60);
  r.wishes = subs.slice(-40).map(x => ({ id: x.id, body: x.body }));
  r.submissions = subs.length;
  return r;
}

const clean = (t: string, max: number) => t.replace(/[\s<>]+/g, ' ').trim().slice(0, max);

export function createDemoBackend(): Backend {
  let heartbeat: number | undefined;
  return {
    mode: 'demo',
    async joinAudience() {
      const beat = () => post({ t: 'here', voter: voterId });
      beat();
      clearInterval(heartbeat);
      heartbeat = window.setInterval(beat, 3000);
    },
    onLive(cb) {
      cb(load().live);
      const l = (m: { t: string }) => { if (m.t === 'sync') cb(load().live); };
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async vote(pollId, choice) {
      const s = load();
      const p = s.polls[pollId];
      if (!p || !p.open || !p.options.includes(choice)) return false;
      (s.votes[pollId] ||= {})[voterId] = choice;
      save(s);
      return true;
    },
    async submit(pollId, body): Promise<SubmitStatus> {
      const s = load();
      const p = s.polls[pollId];
      if (!p || !p.open) return 'closed';
      const text = clean(body, p.kind === 'words' ? 24 : 90);
      if (!text) return 'empty';
      const list = (s.subs[pollId] ||= []);
      if (p.kind === 'wishes') s.subs[pollId] = list.filter(x => x.voter !== voterId);
      else if (list.filter(x => x.voter === voterId).length >= 3) return 'limit';
      s.subs[pollId].push({ id: Math.random().toString(36).slice(2), voter: voterId, body: text, hidden: false, at: Date.now() });
      save(s);
      return 'ok';
    },
    async myAnswers(pollId): Promise<MyAnswers> {
      const s = load();
      return { choice: s.votes[pollId]?.[voterId] ?? null, bodies: (s.subs[pollId] || []).filter(x => x.voter === voterId).map(x => x.body) };
    },
    react(emoji) { post({ t: 'react', emoji }); },

    async presenterReady() { return true; },
    async setLive(poll, _sceneId, sceneLabel) {
      const s = load();
      for (const p of Object.values(s.polls)) p.open = false;
      if (poll) s.polls[poll.id] = { ...poll, open: true };
      s.live = { poll, sceneLabel };
      save(s);
    },
    onResults(pollId, cb) {
      cb(results(load(), pollId));
      const l = (m: { t: string }) => { if (m.t === 'sync') cb(results(load(), pollId)); };
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async fetchResults(pollId) { return results(load(), pollId); },
    onAudienceCount(cb) {
      const seen = new Map<string, number>();
      const l = (m: { t: string; voter?: unknown }) => { if (m.t === 'here' && typeof m.voter === 'string') seen.set(m.voter, Date.now()); };
      listeners.add(l);
      const iv = window.setInterval(() => {
        const now = Date.now();
        for (const [k, t] of seen) if (now - t > 8000) seen.delete(k);
        cb(seen.size);
      }, 1000);
      return () => { listeners.delete(l); clearInterval(iv); };
    },
    onReaction(cb) {
      const l = (m: { t: string; emoji?: unknown }) => { if (m.t === 'react' && typeof m.emoji === 'string') cb(m.emoji); };
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async hideSubmission(id) {
      const s = load();
      for (const list of Object.values(s.subs)) for (const x of list) if (x.id === id) x.hidden = true;
      save(s);
    },
    async resetAll() {
      localStorage.removeItem(KEY);
      save(load());
    },
    async listPolls(): Promise<PollRecord[]> {
      return Object.values(load().polls).map(p => ({ id: p.id, kind: p.kind, question: p.question, options: p.options, awardId: p.awardId, status: p.open ? 'open' : 'closed' }));
    },
    async awardResults() {
      try { return JSON.parse(localStorage.getItem(RESULTS_KEY) || '{}'); } catch { return {}; }
    },
    async saveAwardResults(all) {
      localStorage.setItem(RESULTS_KEY, JSON.stringify(all));
    },
    async photos() {
      try { return JSON.parse(localStorage.getItem(PHOTOS) || '{}'); } catch { return {}; }
    },
    async uploadPhoto(slug, _name, jpeg) {
      const url = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(jpeg); });
      const all = await this.photos();
      all[slug] = url;
      try { localStorage.setItem(PHOTOS, JSON.stringify(all)); } catch { throw new Error('Browser storage is full. Demo mode keeps photos in this browser only; connect Supabase for real uploads.'); }
      post({ t: 'photos' });
      return url;
    },
    async removePhoto(slug) {
      const all = await this.photos();
      delete all[slug];
      localStorage.setItem(PHOTOS, JSON.stringify(all));
      post({ t: 'photos' });
    }
  };
}
