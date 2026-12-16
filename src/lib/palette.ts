import type { PaletteName } from '../content/awards';
import type { BgMode } from '../content/show';

export interface Palette {
  /** Background ramp, outer glow → hot core. */
  ramp: [string, string, string, string];
  /** Text colour that reads on the dark ground. */
  text: string;
  /** Solid accent for cards and buttons (dark text sits on it). */
  solid: string;
}

export const PALETTES: Record<PaletteName, Palette> = {
  violet: { ramp: ['#6d28d9', '#38BDF8', '#A3E635', '#FBBF24'], text: '#c4b5fd', solid: '#b9a4ff' },
  rose: { ramp: ['#A855F7', '#FF2D95', '#FBBF24', '#fff1d6'], text: '#ff9bcb', solid: '#ff7ab8' },
  lime: { ramp: ['#0e7490', '#38BDF8', '#A3E635', '#f4ffd9'], text: '#c9f27a', solid: '#b8ef5a' },
  ocean: { ramp: ['#FF2D95', '#A855F7', '#38BDF8', '#e3f7ff'], text: '#8fdcff', solid: '#6fd0ff' },
  gold: { ramp: ['#db2777', '#FF2D95', '#FBBF24', '#fff6d8'], text: '#ffd27a', solid: '#ffc94d' }
};

/** Weights of the four background fields: ripple arcs, corner bands, centre glow, liquid flow. */
export const MODES: Record<BgMode, [number, number, number, number]> = {
  ripple: [1, 0, 0, 0],
  bands: [0, 1, 0, 0],
  glow: [0, 0, 1, 0],
  flow: [0, 0, 0, 1]
};

export const hexToRgb = (h: string): [number, number, number] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
