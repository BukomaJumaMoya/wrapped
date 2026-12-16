/**
 * Prints the run of show with planned timings, so you can check the night fits.
 *   npm run show:plan              table in the terminal
 *   npm run show:plan -- --md      markdown (used for docs/run-of-show.md)
 */
import { SHOW, fmtTime } from '../src/content/show';
import { AWARDS } from '../src/content/awards';

const md = process.argv.includes('--md');
let t = 0;
const rows: string[][] = [];
for (const s of SHOW) {
  const what = s.kind === 'hall' ? `${s.awards?.length} awards, rapid fire` : s.award ? `${s.award.format}${s.poll ? ' + phone vote' : ''}` : s.poll ? `phone ${s.poll.kind}` : s.kind;
  rows.push([fmtTime(t), fmtTime(s.seconds), s.act, s.label, what]);
  t += s.seconds;
}
const counts = AWARDS.reduce<Record<string, number>>((m, a) => ((m[a.format] = (m[a.format] || 0) + 1), m), {});
if (md) {
  console.log('| Starts | Length | Act | Scene | Format |\n| --- | --- | --- | --- | --- |');
  for (const r of rows) console.log(`| ${r.join(' | ')} |`);
  console.log(`\n**Total: ${fmtTime(t)}** for ${AWARDS.length} awards (${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}).`);
} else {
  for (const r of rows) console.log(r[0].padStart(6), r[1].padStart(6), r[2].padEnd(9), r[3].slice(0, 42).padEnd(43), r[4]);
  console.log(`\nTotal ${fmtTime(t)} · ${AWARDS.length} awards: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}`);
  if (t > 40 * 60) console.log('Warning: the show runs over 40 minutes. Move some awards to "rapid" in src/content/awards.ts.');
}
