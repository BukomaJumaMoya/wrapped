import type { PaletteName } from './awards';

/** Everything about the night that isn't an award. Edit freely. */
export interface EventConfig {
  brand: string;
  edition: string;
  club: string;
  showName: string;
  tagline: string;
  date: string;
  hashtag: string;
  logoUrl: string;
  logoAlt: string;
  signatories: { name: string; role: string }[];
  stats: { id: string; top: string; value: number | null; unit: string; caption: string; palette: PaletteName }[];
  warmup: { question: string; options: string[] };
  words: { question: string; title: string; perPerson: number };
  wishes: { question: string; title: string };
  reactions: readonly string[];
  startTitle: string;
  rulesTitle: string;
  ruleLines: string[];
  joinKick: string;
  joinTitle: string;
  wrappedSub: string;
  act2Title: string;
  act2Sub: string;
  awardsSub: string;
  finaleTitle: string;
  finaleSub: string;
  photoKick: string;
  photoTitle: string;
  photoPoses: string[];
  hiddenScenes: string[];
}

export const DEFAULT_EVENT: EventConfig = {
  brand: '2026 Wrapped',
  edition: 'The Kitante Edition',
  club: 'Rotaract Club of Kitante',
  showName: 'No Notes',
  tagline: 'No reports. Only vibes.',
  /** Printed on every award card. */
  date: 'December 2026',
  hashtag: '#KitanteWrapped',
  logoUrl: '/branding/kitante-logo.svg',
  logoAlt: 'Rotaract Club of Kitante logo',
  /** Signature lines on the award cards. Leave the list empty to hide them. */
  signatories: [
    { name: '[Name]', role: 'Club President' },
    { name: '[Name]', role: 'Club Secretary' }
  ],
  /** Your Year in Numbers. Set value to a number to get a count-up; null shows the placeholder. */
  stats: [
    { id: 'fellowships', top: 'Kitante, you came through', value: null as number | null, unit: 'fellowships this year', caption: 'And you came to at least… some of them.', palette: 'violet' as PaletteName },
    { id: 'messages', top: 'The group chat never slept', value: null as number | null, unit: 'messages in the group chat', caption: 'Half of them were “Good morning team” with zero replies.', palette: 'rose' as PaletteName },
    { id: 'voice-notes', top: 'You sent voice notes. A lot.', value: null as number | null, unit: 'minutes of voice notes', caption: 'We could have finished a degree.', palette: 'gold' as PaletteName },
    { id: 'projects', top: 'Between the chaos, you did good', value: null as number | null, unit: 'service projects', caption: 'One clap. Okay, back to chaos.', palette: 'lime' as PaletteName }
  ],
  warmup: {
    question: 'Warm-up: how was your 2026?',
    options: ['Main character energy', 'Side quest after side quest', 'Still loading', 'One long plot twist']
  },
  words: { question: '2026 in one word', title: '2026 in one word', perPerson: 3 },
  wishes: { question: 'One thing you want from Kitante in 2027', title: 'What do you want|from 2027?' },
  reactions: ['🔥', '😂', '👏', '😭'] as const,
  startTitle: 'Buckle up, Kitante',
  rulesTitle: 'House rules for tonight',
  ruleLines: ['No reports.', 'No minutes.', 'No notes.'],
  joinKick: 'Tonight, you decide things',
  joinTitle: 'Grab your|phone',
  wrappedSub: 'We’ve analysed your data. We have… concerns.',
  act2Title: 'Still|unhinged',
  act2Sub: 'Ten more. Keep the noise up.',
  awardsSub: 'You nominated. We counted. Don’t come for the messenger.',
  finaleTitle: 'Saved the|best for last',
  finaleSub: 'Four awards. The big ones.',
  photoKick: 'Group photo · winners up front',
  photoTitle: 'Share your|Wrapped',
  photoPoses: ['Normal. Smile like your parents are watching.', 'Your most dramatic Main Character pose.', 'Everybody shout “No notes!”'],
  hiddenScenes: []
};

export let EVENT: EventConfig = { ...DEFAULT_EVENT, stats: DEFAULT_EVENT.stats.map(s => ({ ...s })), warmup: { ...DEFAULT_EVENT.warmup, options: [...DEFAULT_EVENT.warmup.options] }, words: { ...DEFAULT_EVENT.words }, wishes: { ...DEFAULT_EVENT.wishes }, signatories: [...DEFAULT_EVENT.signatories], ruleLines: [...DEFAULT_EVENT.ruleLines], reactions: [...DEFAULT_EVENT.reactions], photoPoses: [...DEFAULT_EVENT.photoPoses], hiddenScenes: [] };

export function setEvent(config: EventConfig | null) {
  if (!config) { EVENT = { ...DEFAULT_EVENT, stats: DEFAULT_EVENT.stats.map(s => ({ ...s })), warmup: { ...DEFAULT_EVENT.warmup, options: [...DEFAULT_EVENT.warmup.options] }, words: { ...DEFAULT_EVENT.words }, wishes: { ...DEFAULT_EVENT.wishes }, signatories: [...DEFAULT_EVENT.signatories], ruleLines: [...DEFAULT_EVENT.ruleLines], reactions: [...DEFAULT_EVENT.reactions], photoPoses: [...DEFAULT_EVENT.photoPoses], hiddenScenes: [] }; return; }
  EVENT = {
    ...DEFAULT_EVENT,
    ...config,
    stats: config.stats?.map(s => ({ ...s })) ?? DEFAULT_EVENT.stats.map(s => ({ ...s })),
    warmup: { ...DEFAULT_EVENT.warmup, ...config.warmup, options: [...(config.warmup?.options ?? DEFAULT_EVENT.warmup.options)] },
    words: { ...DEFAULT_EVENT.words, ...config.words },
    wishes: { ...DEFAULT_EVENT.wishes, ...config.wishes },
    signatories: config.signatories?.map(s => ({ ...s })) ?? [...DEFAULT_EVENT.signatories],
    ruleLines: [...(config.ruleLines ?? DEFAULT_EVENT.ruleLines)],
    reactions: [...(config.reactions ?? DEFAULT_EVENT.reactions)],
    photoPoses: [...(config.photoPoses ?? DEFAULT_EVENT.photoPoses)],
    hiddenScenes: [...(config.hiddenScenes ?? [])]
  };
}

export type Reaction = (typeof DEFAULT_EVENT.reactions)[number];
