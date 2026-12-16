/**
 * After the event: copies live-vote winners (People's Choice and any other `live` award)
 * from Supabase into src/content/results.json, so their cards show the room's choice.
 *
 *   npm run live:pull
 *
 * Needs VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { AWARDS } from '../src/content/awards';

const root = path.resolve(import.meta.dirname, '..');
const envPath = path.join(root, '.env');
if (fs.existsSync(envPath)) for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
const url = process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error('Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env'); process.exit(1); }
const sb = createClient(url, key, { auth: { persistSession: false } });

const resultsPath = path.join(root, 'src/content/results.json');
const results = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));

for (const a of AWARDS.filter(x => x.format === 'live')) {
  const { data, error } = await sb.from('votes').select('choice').eq('poll_id', `live-${a.id}`);
  if (error) { console.error(a.id, error.message); continue; }
  const counts = new Map<string, number>();
  for (const v of data ?? []) counts.set(v.choice, (counts.get(v.choice) ?? 0) + 1);
  const sorted = [...counts.entries()].sort((x, y) => y[1] - x[1]);
  if (!sorted.length) { console.log(`${a.title}: no votes`); continue; }
  const top = sorted.filter(([, n]) => n === sorted[0][1]).map(([c]) => c);
  results.awards[a.id] = { ...results.awards[a.id], winner: top.join(' & '), tie: top.length > 1 };
  console.log(`${a.title}: ${top.join(' & ')} (${sorted.map(([c, n]) => `${c} ${n}`).join(', ')})`);
}
fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2) + '\n');
console.log('Updated src/content/results.json. Re-render those cards with npm run cards:render -- --only <id>.');
