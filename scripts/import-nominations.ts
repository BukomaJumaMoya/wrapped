/**
 * Turns the Google Form responses into src/content/results.json.
 *
 *   npm run nominations:import -- nominations/responses.csv
 *
 * Get the CSV from the form's linked Google Sheet (File → Download → CSV), or from
 * the form itself (Responses → ⋮ → Download responses). Each column whose header matches
 * an award's `formTitle` is counted; names are cleaned, merged case-insensitively and
 * mapped through src/content/aliases.json. Winners are the most-nominated names; ties are
 * flagged so you can decide them (or make that award a live vote).
 *
 * Options:
 *   --keep-winners   keep any winner you edited by hand in results.json
 *   --min 1          ignore names nominated fewer than this many times
 */
import fs from 'node:fs';
import path from 'node:path';
import Papa from 'papaparse';
import { AWARDS } from '../src/content/awards';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
if (!file) { console.error('Usage: npm run nominations:import -- path/to/responses.csv [--keep-winners] [--min 1]'); process.exit(1); }
const keepWinners = args.includes('--keep-winners');
const minIdx = args.indexOf('--min');
const min = minIdx >= 0 ? Number(args[minIdx + 1]) || 1 : 1;

const root = path.resolve(import.meta.dirname, '..');
const resultsPath = path.join(root, 'src/content/results.json');
const aliasesRaw = JSON.parse(fs.readFileSync(path.join(root, 'src/content/aliases.json'), 'utf8')).aliases as Record<string, string>;
const aliases = new Map(Object.entries(aliasesRaw).map(([k, v]) => [k.toLowerCase().trim(), v]));
const previous = fs.existsSync(resultsPath) ? JSON.parse(fs.readFileSync(resultsPath, 'utf8')) : { awards: {} };

const norm = (s: string) => s.normalize('NFKC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
const titleCase = (s: string) => s.replace(/\S+/g, w => (w.length > 2 || /^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w));

/** Clean one free-text answer into zero or more names. */
function namesIn(answer: string): string[] {
  return answer
    .replace(/\p{Extended_Pictographic}/gu, '')
    .split(/\s*(?:,|\/|&|\band\b|\n|;|\+)\s*/i)
    .map(s => s.replace(/^@+/, '').replace(/[.!?:"'()[\]]+$/g, '').replace(/^["'(]+/, '').replace(/\s+/g, ' ').trim())
    .filter(s => s.length > 1 && !/^(n\/?a|none|no one|nobody|idk|-+|\?+)$/i.test(s))
    .map(s => {
      const a = aliases.get(s.toLowerCase());
      if (a) return a;
      return s === s.toLowerCase() || s === s.toUpperCase() ? titleCase(s.toLowerCase()) : s;
    });
}

const csv = Papa.parse<Record<string, string>>(fs.readFileSync(path.resolve(file), 'utf8'), { header: true, skipEmptyLines: true });
const headers = csv.meta.fields ?? [];
const byHeader = new Map(headers.map(h => [norm(h), h]));

const out: Record<string, unknown> = {};
const report: string[] = [];
const missing: string[] = [];
const ties: string[] = [];

for (const a of AWARDS) {
  const col = byHeader.get(norm(a.formTitle));
  if (!col) { missing.push(a.formTitle); out[a.id] = previous.awards?.[a.id] ?? { winner: 'Winner', nominees: [], tie: false, photo: null }; continue; }
  const tally = new Map<string, { name: string; count: number }>();
  for (const row of csv.data) {
    // One person's answer counts each name once.
    for (const n of new Set(namesIn(row[col] ?? '').map(x => x.toLowerCase()))) {
      const display = namesIn(row[col] ?? '').find(x => x.toLowerCase() === n)!;
      const t = tally.get(n) ?? { name: display, count: 0 };
      t.count++;
      tally.set(n, t);
    }
  }
  const nominees = [...tally.values()].filter(n => n.count >= min).sort((x, y) => y.count - x.count || x.name.localeCompare(y.name));
  const tie = nominees.length > 1 && nominees[0].count === nominees[1].count;
  const prev = previous.awards?.[a.id];
  const winner = keepWinners && prev?.winner && prev.winner !== 'Nominee A' && prev.winner !== 'Winner' ? prev.winner : nominees[0]?.name ?? 'Winner';
  out[a.id] = { winner, nominees: nominees.slice(0, 8), tie, photo: prev?.photo ?? null };
  report.push(`${a.title.slice(0, 44).padEnd(45)} ${String(nominees.length).padStart(3)} names   ${nominees.slice(0, 3).map(n => `${n.name} (${n.count})`).join(', ')}${tie ? '   ← TIE' : ''}`);
  if (tie) ties.push(`${a.title}: ${nominees.filter(n => n.count === nominees[0].count).map(n => n.name).join(' vs ')}`);
}

fs.writeFileSync(resultsPath, JSON.stringify({ generatedAt: new Date().toISOString(), source: path.basename(file), responses: csv.data.length, awards: out }, null, 2) + '\n');

console.log(`\n${csv.data.length} responses → src/content/results.json\n`);
console.log(report.join('\n'));
if (ties.length) console.log(`\nTies to decide (or make them live votes in src/content/awards.ts):\n  ${ties.join('\n  ')}`);
if (missing.length) console.log(`\nNo matching column for:\n  ${missing.join('\n  ')}\nCheck the formTitle values in src/content/awards.ts.`);
console.log('\nSpelling variants of the same person? Add them to src/content/aliases.json and run this again.');
