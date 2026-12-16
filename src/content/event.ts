import type { PaletteName } from './awards';

/** Everything about the night that isn't an award. Edit freely. */
export const EVENT = {
  brand: '2026 Wrapped',
  edition: 'The Kitante Edition',
  club: 'Rotaract Club of Kitante',
  showName: 'No Notes',
  tagline: 'No reports. Only vibes.',
  /** Printed on every award card. */
  date: 'December 2026',
  hashtag: '#KitanteWrapped',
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
  words: { question: '2026 in one word', perPerson: 3 },
  wishes: { question: 'One thing you want from Kitante in 2027' },
  reactions: ['🔥', '😂', '👏', '😭'] as const
};

export type Reaction = (typeof EVENT.reactions)[number];
