import { AWARDS, FORMAT_SECONDS, type Act, type Award, type PaletteName } from './awards';
import { EVENT } from './event';
import { liveOptions, topThree } from './results';

export type BgMode = 'ripple' | 'bands' | 'glow' | 'flow';
export type PollKind = 'choice' | 'words' | 'wishes';

export interface PollSpec {
  id: string;
  kind: PollKind;
  question: string;
  options: string[];
  /** The poll is open while openFrom <= step < openUntil. */
  openFrom: number;
  openUntil: number;
  awardId?: string;
}

export type SceneKind =
  | 'intro' | 'title' | 'rules' | 'join' | 'divider' | 'stat'
  | 'headline' | 'reveal' | 'live' | 'hall' | 'words' | 'wishes' | 'photo' | 'closing';

export interface Scene {
  id: string;
  kind: SceneKind;
  label: string;
  act: string;
  /** Number of extra clicks inside the scene (0 = one click moves on). */
  steps: number;
  /** Planned time on stage, in seconds. */
  seconds: number;
  palette: PaletteName;
  bg: BgMode;
  award?: Award;
  awards?: Award[];
  poll?: PollSpec;
  /** Only shown when live voting is connected. */
  liveOnly?: boolean;
  text?: { kicker?: string; title?: string; sub?: string };
  stat?: (typeof EVENT.stats)[number];
}

const BGS: BgMode[] = ['ripple', 'bands', 'flow'];

function awardScene(a: Award, i: number): Scene {
  const bg = BGS[i % BGS.length];
  const base = { id: a.id, label: a.title, act: a.act, palette: a.palette, bg, award: a, seconds: FORMAT_SECONDS[a.format] };
  if (a.format === 'headline') {
    const steps = a.pack ? 4 : 3;
    return {
      ...base, kind: 'headline', steps, bg: a.pack ? 'glow' : bg,
      poll: a.predict ? { id: `predict-${a.id}`, kind: 'choice', question: `Who takes #1 for ${a.title}?`, options: topThree(a.id).slice().sort((x, y) => x.localeCompare(y)), openFrom: 0, openUntil: 1, awardId: a.id } : undefined
    };
  }
  if (a.format === 'live') {
    return { ...base, kind: 'live', steps: 1, bg: 'glow', poll: { id: `live-${a.id}`, kind: 'choice', question: `${a.title}: who wins?`, options: liveOptions(a.id), openFrom: 0, openUntil: 1, awardId: a.id } };
  }
  return { ...base, kind: 'reveal', steps: 1 };
}

function divider(id: string, label: string, act: string, palette: PaletteName, text: Scene['text'], seconds = 12, bg: BgMode = 'ripple'): Scene {
  return { id, kind: 'divider', label, act, steps: 0, seconds, palette, bg, text };
}

export function buildShow(): Scene[] {
  const byAct = (act: Act) => AWARDS.filter(a => a.act === act);
  const s: Scene[] = [];

  s.push({ id: 'start', kind: 'intro', label: 'Buckle up', act: 'opening', steps: 0, seconds: 10, palette: 'violet', bg: 'ripple', text: { title: 'Buckle up, Kitante' } });
  s.push({ id: 'title', kind: 'title', label: 'Title', act: 'opening', steps: 0, seconds: 30, palette: 'rose', bg: 'ripple' });
  s.push({ id: 'rules', kind: 'rules', label: 'House rules', act: 'opening', steps: 3, seconds: 40, palette: 'lime', bg: 'bands' });
  s.push({
    id: 'join', kind: 'join', label: 'Grab your phone', act: 'opening', steps: 0, seconds: 120, palette: 'ocean', bg: 'glow', liveOnly: true,
    poll: { id: 'warmup', kind: 'choice', question: EVENT.warmup.question, options: EVENT.warmup.options, openFrom: 0, openUntil: 1 }
  });

  s.push(divider('wrapped', 'Your 2026 Wrapped', 'numbers', 'lime', { kicker: EVENT.club, title: 'Your 2026|Wrapped', sub: 'We’ve analysed your data. We have… concerns.' }, 12, 'flow'));
  EVENT.stats.forEach((st, i) => s.push({ id: `stat-${st.id}`, kind: 'stat', label: st.unit, act: 'numbers', steps: 0, seconds: 25, palette: st.palette, bg: BGS[i % 3], stat: st }));

  s.push({ id: 'awards', kind: 'divider', label: 'The awards', act: 'act1', steps: 1, seconds: 20, palette: 'violet', bg: 'glow', text: { kicker: `${AWARDS.length} awards · nominated by you`, title: 'The Awards', sub: 'You nominated. We counted. Don’t come for the messenger.' } });
  byAct('act1').forEach((a, i) => s.push(awardScene(a, i)));

  s.push({
    id: 'words', kind: 'words', label: '2026 in one word', act: 'break', steps: 0, seconds: 120, palette: 'ocean', bg: 'bands', liveOnly: true,
    poll: { id: 'words', kind: 'words', question: EVENT.words.question, options: [], openFrom: 0, openUntil: 1 }
  });

  s.push(divider('act2', 'Act two', 'act2', 'rose', { kicker: 'Act two', title: 'Still|unhinged', sub: 'Ten more. Keep the noise up.' }, 10, 'flow'));
  byAct('act2').forEach((a, i) => s.push(awardScene(a, i + 1)));

  const hall = byAct('hall');
  s.push(divider('hall-intro', 'Hall of Fame', 'hall', 'gold', { kicker: `${hall.length} awards · rapid fire`, title: 'Hall of|Fame', sub: 'Every one of these gets a card. Cheer fast.' }, 12, 'glow'));
  s.push({ id: 'hall', kind: 'hall', label: 'Hall of Fame', act: 'hall', steps: Math.max(0, hall.length - 1), seconds: hall.length * FORMAT_SECONDS.rapid, palette: 'gold', bg: 'flow', awards: hall });

  s.push(divider('finale', 'The finale', 'finale', 'violet', { kicker: 'The finale', title: 'Saved the|best for last', sub: 'Four awards. The big ones.' }, 10, 'ripple'));
  byAct('finale').forEach((a, i) => s.push(awardScene(a, i)));

  s.push({
    id: 'wishes', kind: 'wishes', label: '2027 wishes', act: 'closing', steps: 0, seconds: 120, palette: 'lime', bg: 'glow', liveOnly: true,
    poll: { id: 'wishes', kind: 'wishes', question: EVENT.wishes.question, options: [], openFrom: 0, openUntil: 1 }
  });
  s.push({ id: 'photo', kind: 'photo', label: 'Group photo', act: 'closing', steps: 3, seconds: 75, palette: 'rose', bg: 'ripple' });
  s.push({ id: 'closing', kind: 'closing', label: 'Good night', act: 'closing', steps: 0, seconds: 45, palette: 'violet', bg: 'ripple' });
  return s;
}

/** The run of show. Rebuilt after winners/nominees load from the admin panel (poll options use them). */
export let SHOW = buildShow();
export function rebuildShow() { SHOW = buildShow(); }

export const fmtTime = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
