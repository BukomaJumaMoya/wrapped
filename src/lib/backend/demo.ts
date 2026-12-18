/**
 * Demo backend: no server. State lives in localStorage and syncs between tabs of one
 * browser with BroadcastChannel. Open /present in one tab and / in a few others
 * (each tab is a separate "phone") to rehearse the whole night offline.
 */
import type { Backend, LivePoll, LiveState, MyAnswers, PollRecord, Results, SubmitStatus } from './types';
import type { Award } from '../../content/awards';
import { emptyResults } from './types';

interface Board { live: LiveState; polls: Record<string, LivePoll & { open: boolean }> }
interface Mine { votes: Record<string, string>; subs: { id: string; poll: string; body: string; at: number }[] }

// Each writer owns its own key so tabs never overwrite each other:
// the presenter owns the board, every phone owns its answers, the admin owns the hidden list.
const BOARD = 'kw-demo-board';
const MINE = 'kw-demo-p:';
const HIDDEN = 'kw-demo-hidden';
const PHOTOS = 'kw-demo-photos';
const RESULTS_KEY = 'kw-demo-results';
const CATEGORIES_KEY = 'kw-demo-categories';
const EVENT_KEY = 'kw-demo-event';
const ch = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('kw-demo') : null;
const listeners = new Set<(m: { t: string; [k: string]: unknown }) => void>();
ch?.addEventListener('message', e => listeners.forEach(l => l(e.data)));
const post = (m: { t: string; [k: string]: unknown }) => { ch?.postMessage(m); listeners.forEach(l => l(m)); };

// Tabs can read slightly stale localStorage, so every write also travels in the message
// and each tab keeps the freshest copy in memory.
const mem = new Map<string, unknown>();
listeners.add(m => { if (m.t === 'sync' && typeof m.key === 'string') { if (m.v === null) mem.delete(m.key); else mem.set(m.key, m.v); } });
function read<T>(key: string, fallback: T): T {
  if (mem.has(key)) return mem.get(key) as T;
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v ?? fallback; } catch { return fallback; }
}
function write(key: string, v: unknown) {
  try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ }
  post({ t: 'sync', key, v });
}
const board = (): Board => read<Board>(BOARD, { live: { poll: null, sceneLabel: null }, polls: {} });
const mineOf = (voter: string): Mine => read<Mine>(MINE + voter, { votes: {}, subs: [] });
function everyone(): [string, Mine][] {
  const keys = new Set<string>([...mem.keys()].filter(k => k.startsWith(MINE)));
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith(MINE)) keys.add(k); } } catch { /* ignore */ }
  return [...keys].map(k => [k.slice(MINE.length), read<Mine>(k, { votes: {}, subs: [] })] as [string, Mine]).filter(([, m]) => m.votes);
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

function results(pollId: string): Results {
  const r = emptyResults(pollId);
  const hidden = new Set(read<string[]>(HIDDEN, []));
  const subs: { id: string; body: string; at: number }[] = [];
  for (const [, m] of everyone()) {
    const c = m.votes[pollId];
    if (c) { r.counts[c] = (r.counts[c] || 0) + 1; r.total++; }
    for (const x of m.subs) if (x.poll === pollId && !hidden.has(x.id)) subs.push(x);
  }
  subs.sort((a, b) => a.at - b.at);
  const words = new Map<string, { w: string; n: number }>();
  for (const x of subs) {
    const k = x.body.toLowerCase();
    if (!words.has(k)) words.set(k, { w: x.body, n: 0 });
    words.get(k)!.n++;
  }
  r.words = [...words.values()].sort((a, b) => b.n - a.n).slice(0, 60);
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
      cb(board().live);
      const l = (m: { t: string }) => { if (m.t === 'sync') cb(board().live); };
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async vote(pollId, choice) {
      const p = board().polls[pollId];
      if (!p || !p.open || !p.options.includes(choice)) return false;
      const m = mineOf(voterId);
      m.votes[pollId] = choice;
      write(MINE + voterId, m);
      return true;
    },
    async submit(pollId, body): Promise<SubmitStatus> {
      const p = board().polls[pollId];
      if (!p || !p.open) return 'closed';
      const text = clean(body, p.kind === 'words' ? 24 : 90);
      if (!text) return 'empty';
      const m = mineOf(voterId);
      if (p.kind === 'wishes') m.subs = m.subs.filter(x => x.poll !== pollId);
      else if (m.subs.filter(x => x.poll === pollId).length >= 3) return 'limit';
      m.subs.push({ id: Math.random().toString(36).slice(2), poll: pollId, body: text, at: Date.now() });
      write(MINE + voterId, m);
      return 'ok';
    },
    async myAnswers(pollId): Promise<MyAnswers> {
      const m = mineOf(voterId);
      return { choice: m.votes[pollId] ?? null, bodies: m.subs.filter(x => x.poll === pollId).map(x => x.body) };
    },
    react(emoji) { post({ t: 'react', emoji }); },

    async presenterReady() { return true; },
    async setLive(poll, _sceneId, sceneLabel) {
      const b = board();
      for (const p of Object.values(b.polls)) p.open = false;
      if (poll) b.polls[poll.id] = { ...poll, open: true };
      b.live = { poll, sceneLabel };
      write(BOARD, b);
    },
    onResults(pollId, cb) {
      cb(results(pollId));
      const l = (m: { t: string }) => { if (m.t === 'sync') cb(results(pollId)); };
      listeners.add(l);
      return () => listeners.delete(l);
    },
    async fetchResults(pollId) { return results(pollId); },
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
      const h = read<string[]>(HIDDEN, []);
      if (!h.includes(id)) h.push(id);
      write(HIDDEN, h);
    },
    async resetAll() {
      for (const [v] of everyone()) write(MINE + v, null);
      write(HIDDEN, null);
      try { localStorage.removeItem('kw-demo-store'); } catch { /* ignore */ }
      write(BOARD, { live: { poll: null, sceneLabel: null }, polls: {} });
    },
    async listPolls(): Promise<PollRecord[]> {
      return Object.values(board().polls).map(p => ({ id: p.id, kind: p.kind, question: p.question, options: p.options, awardId: p.awardId, status: p.open ? 'open' : 'closed' }));
    },
    async awardResults() {
      try { return JSON.parse(localStorage.getItem(RESULTS_KEY) || '{}'); } catch { return {}; }
    },
    async saveAwardResults(all) {
      localStorage.setItem(RESULTS_KEY, JSON.stringify(all));
    },
    async awardCategories() {
      try {
        const saved = localStorage.getItem(CATEGORIES_KEY);
        return saved === null ? null : JSON.parse(saved) as Award[];
      } catch { return null; }
    },
    async saveAwardCategories(all) {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(all));
      post({ t: 'categories' });
    },
    async eventConfig() {
      try {
        const saved = localStorage.getItem(EVENT_KEY);
        return saved === null ? null : JSON.parse(saved);
      } catch { return null; }
    },
    async saveEventConfig(config) {
      localStorage.setItem(EVENT_KEY, JSON.stringify(config));
      post({ t: 'event' });
    },
    async photos() {
      try { return JSON.parse(localStorage.getItem(PHOTOS) || '{}'); } catch { return {}; }
    },
    onPhotos(cb) {
      const sync = (m: { t: string }) => {
        if (m.t !== 'photos') return;
        try { cb(JSON.parse(localStorage.getItem(PHOTOS) || '{}')); } catch { cb({}); }
      };
      listeners.add(sync);
      return () => listeners.delete(sync);
    },
    async uploadPhoto(slug, _name, jpeg) {
      const url = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(jpeg); });
      const all = await this.photos();
      all[slug] = url;
      try { localStorage.setItem(PHOTOS, JSON.stringify(all)); } catch { throw new Error('Browser storage is full. Demo mode keeps photos in this browser only; connect Supabase for real uploads.'); }
      post({ t: 'photos' });
      return url;
    },
    async uploadBrandLogo(file) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read logo file.'));
        reader.readAsDataURL(file);
      });
    },
    async removePhoto(slug) {
      const all = await this.photos();
      delete all[slug];
      localStorage.setItem(PHOTOS, JSON.stringify(all));
      post({ t: 'photos' });
    }
  };
}
