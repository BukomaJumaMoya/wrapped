/**
 * Renders every award card to print-quality PNGs (2160 px wide) with headless Chromium.
 *
 *   npm run build && npm run preview        # in one terminal
 *   npm run cards:render                    # in another
 *
 * Options:
 *   --base http://localhost:4173   where the app is running
 *   --only best-laugh,heart        just these awards
 *   --format story|post            one format (default: both)
 *   --scale 2                      device pixel ratio (2 = 2160 px wide)
 *   --upload                       upload to the public Supabase Storage bucket "cards"
 *                                  (needs VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env)
 *
 * First run only: npx playwright install chromium
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { AWARDS } from '../src/content/awards';

const args = process.argv.slice(2);
const opt = (name: string, def?: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const base = (opt('base', 'http://localhost:4173') as string).replace(/\/+$/, '');
const only = opt('only')?.split(',').map(s => s.trim());
const formats = (opt('format') ? [opt('format')] : ['story', 'post']) as ('story' | 'post')[];
const scale = Number(opt('scale', '2'));
const upload = args.includes('--upload');
const outDir = path.resolve(import.meta.dirname, '../cards-out');
fs.mkdirSync(outDir, { recursive: true });

function loadEnv() {
  const p = path.resolve(import.meta.dirname, '../.env');
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

async function uploader() {
  loadEnv();
  const url = process.env.VITE_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env to upload.');
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(url, key, { auth: { persistSession: false } });
  await sb.storage.createBucket('cards', { public: true }).catch(() => {});
  return async (name: string, file: string) => {
    const { error } = await sb.storage.from('cards').upload(name, fs.readFileSync(file), { contentType: 'image/png', upsert: true });
    if (error) throw error;
  };
}

const list = AWARDS.filter(a => !only || only.includes(a.id));
const put = upload ? await uploader() : null;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: scale });
const page = await ctx.newPage();
let n = 0;
for (const a of list) {
  for (const f of formats) {
    await page.goto(`${base}/render/${a.id}/${f}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => (window as unknown as { __cardReady?: boolean }).__cardReady === true, null, { timeout: 20000 });
    const file = path.join(outDir, `${a.id}-${f}.png`);
    await page.locator('#card').screenshot({ path: file });
    if (put) await put(`${a.id}-${f}.png`, file);
    n++;
    process.stdout.write(`\r${n}/${list.length * formats.length} ${a.id}-${f}.png            `);
  }
}
await browser.close();
console.log(`\nDone: ${n} cards in cards-out/${put ? ' and uploaded to Supabase Storage (bucket "cards")' : ''}.`);
if (put) console.log(`Set VITE_CARDS_BASE_URL=${process.env.VITE_SUPABASE_URL}/storage/v1/object/public/cards so card pages download these files.`);
