/**
 * Turns the Google Form responses into src/content/results.json (the built-in defaults).
 * You can do the same from the admin panel: /admin → Winners & nominees → Import CSV.
 *
 *   npm run nominations:import -- nominations/responses.csv [--keep-winners] [--min 1]
 */
import fs from 'node:fs';
import path from 'node:path';
import { AWARDS } from '../src/content/awards';
import { tallyCsv } from '../src/lib/nominations';

const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--'));
if (!file) { console.error('Usage: npm run nominations:import -- path/to/responses.csv [--keep-winners] [--min 1]'); process.exit(1); }
const keepWinners = args.includes('--keep-winners');
const minIdx = args.indexOf('--min');
const min = minIdx >= 0 ? Number(args[minIdx + 1]) || 1 : 1;

const root = path.resolve(import.meta.dirname, '..');
const resultsPath = path.join(root, 'src/content/results.json');
const aliases = JSON.parse(fs.readFileSync(path.join(root, 'src/content/aliases.json'), 'utf8')).aliases as Record<string, string>;
const previous = fs.existsSync(resultsPath) ? JSON.parse(fs.readFileSync(resultsPath, 'utf8')) : { awards: {} };

const t = tallyCsv(fs.readFileSync(path.resolve(file), 'utf8'), aliases, min);
const awards: Record<string, unknown> = {};
for (const a of AWARDS) {
  const prev = previous.awards?.[a.id];
  const r = t.awards[a.id];
  if (!r) { awards[a.id] = prev ?? { winner: 'Winner', nominees: [], tie: false, photo: null }; continue; }
  const keep = keepWinners && prev?.winner && !/^(Nominee [A-C]|Winner)$/.test(prev.winner);
  awards[a.id] = { ...r, winner: keep ? prev.winner : r.winner, photo: prev?.photo ?? null };
  const top = r.nominees.slice(0, 3).map(n => `${n.name} (${n.count})`).join(', ');
  console.log(`${a.title.slice(0, 44).padEnd(45)} ${top}${r.tie ? '   ← TIE' : ''}`);
}
fs.writeFileSync(resultsPath, JSON.stringify({ generatedAt: new Date().toISOString(), source: path.basename(file), responses: t.responses, awards }, null, 2) + '\n');
console.log(`\n${t.responses} responses → src/content/results.json`);
if (t.ties.length) console.log(`\nTies to decide:\n  ${t.ties.join('\n  ')}`);
if (t.missing.length) console.log(`\nNo matching column for:\n  ${t.missing.join('\n  ')}`);
