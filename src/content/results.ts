import data from './results.json';

export interface Nominee { name: string; count: number }
export interface AwardResult {
  winner: string;
  nominees: Nominee[];
  /** True when the top two nominees had the same number of nominations. */
  tie: boolean;
  /** Optional photo for the card: a path under /public (e.g. "/photos/best-laugh.jpg") or a full URL. */
  photo: string | null;
}

interface ResultsFile {
  generatedAt: string | null;
  source: string;
  responses: number;
  awards: Record<string, AwardResult>;
}

export const RESULTS = data as ResultsFile;

const EMPTY: AwardResult = { winner: 'Winner', nominees: [], tie: false, photo: null };

/** Winners and nominees saved in /admin. They take priority over results.json. */
let overrides: Record<string, AwardResult> = {};
export function applyOverrides(o: Record<string, AwardResult>) { overrides = o; }
export const hasOverride = (id: string) => id in overrides;
export const overrideCount = () => Object.keys(overrides).length;

export function resultFor(id: string): AwardResult {
  return overrides[id] ?? RESULTS.awards[id] ?? EMPTY;
}

/** True for the built-in placeholder names ("Nominee A", "Winner"). */
export const isPlaceholder = (name: string) => /^(Nominee [A-Z]|Winner|—)$/.test(name.trim());

/** Top three for a ranked reveal, best first, padded so the layout never breaks. */
export function topThree(id: string): string[] {
  const r = resultFor(id);
  const names = [r.winner, ...r.nominees.map(n => n.name).filter(n => n !== r.winner)];
  while (names.length < 3) names.push('—');
  return names.slice(0, 3);
}

/** Options for a live vote: the top nominees (up to four), alphabetical so order gives nothing away. */
export function liveOptions(id: string): string[] {
  const r = resultFor(id);
  const names = r.nominees.slice(0, 4).map(n => n.name);
  return (names.length ? names : [r.winner]).slice().sort((a, b) => a.localeCompare(b));
}

export function initials(name: string): string {
  const parts = name.replace(/[^\p{L}\p{N}\s'-]/gu, '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length || /^nominee$|^winner$/i.test(parts[0])) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
