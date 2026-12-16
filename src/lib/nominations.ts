/**
 * Counts Google Form nominations. Shared by the admin panel (CSV upload in the browser)
 * and scripts/import-nominations.ts (command line).
 */
import Papa from 'papaparse';
import { AWARDS } from '../content/awards';
import type { AwardResult } from '../content/results';

export interface Tally {
  responses: number;
  awards: Record<string, AwardResult>;
  /** Award titles whose form column was not found in the CSV. */
  missing: string[];
  /** "Best Laugh: Ann vs Ben" for every award where the top names are level. */
  ties: string[];
}

const norm = (s: string) => s.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
const titleCase = (s: string) => s.replace(/\S+/g, w => w[0].toUpperCase() + w.slice(1));

/** Clean one free-text answer into zero or more names. */
export function namesIn(answer: string, aliases: Map<string, string>): string[] {
  return answer
    .replace(/\p{Extended_Pictographic}/gu, '')
    .split(/\s*(?:,|\/|&|\band\b|\n|;|\+)\s*/i)
    .map(s => s.replace(/^@+/, '').replace(/[.!?:"'()[\]]+$/g, '').replace(/^["'(]+/, '').replace(/\s+/g, ' ').trim())
    .filter(s => s.length > 1 && !/^(n\/?a|none|no one|nobody|idk|-+|\?+)$/i.test(s))
    .map(s => aliases.get(s.toLowerCase()) ?? (s === s.toLowerCase() || s === s.toUpperCase() ? titleCase(s.toLowerCase()) : s));
}

export function tallyCsv(csvText: string, aliasMap: Record<string, string> = {}, min = 1): Tally {
  const aliases = new Map(Object.entries(aliasMap).map(([k, v]) => [k.toLowerCase().trim(), v]));
  const csv = Papa.parse<Record<string, string>>(csvText, { header: true, skipEmptyLines: true });
  const byHeader = new Map((csv.meta.fields ?? []).map(h => [norm(h), h]));
  const out: Tally = { responses: csv.data.length, awards: {}, missing: [], ties: [] };
  for (const a of AWARDS) {
    const col = byHeader.get(norm(a.formTitle));
    if (!col) { out.missing.push(a.title); continue; }
    const tally = new Map<string, { name: string; count: number }>();
    for (const row of csv.data) {
      const names = namesIn(row[col] ?? '', aliases);
      // One person's answer counts each name once.
      for (const key of new Set(names.map(x => x.toLowerCase()))) {
        const t = tally.get(key) ?? { name: names.find(x => x.toLowerCase() === key)!, count: 0 };
        t.count++;
        tally.set(key, t);
      }
    }
    const nominees = [...tally.values()].filter(n => n.count >= min).sort((x, y) => y.count - x.count || x.name.localeCompare(y.name));
    if (!nominees.length) continue;
    const tie = nominees.length > 1 && nominees[0].count === nominees[1].count;
    out.awards[a.id] = { winner: nominees[0].name, nominees: nominees.slice(0, 8), tie, photo: null };
    if (tie) out.ties.push(`${a.title}: ${nominees.filter(n => n.count === nominees[0].count).map(n => n.name).join(' vs ')}`);
  }
  return out;
}
