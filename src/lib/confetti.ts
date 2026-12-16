/** Lightweight canvas confetti that sits above everything. */
const COLORS = ['#FF2D95', '#A855F7', '#A3E635', '#38BDF8', '#FBBF24', '#ffffff'];
interface P { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; c: string; life: number }
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let parts: P[] = [];
let running = false;
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function ensure() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '50' });
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  const size = () => { canvas!.width = innerWidth * devicePixelRatio; canvas!.height = innerHeight * devicePixelRatio; };
  size();
  addEventListener('resize', size);
}

export function burst(power: 1 | 2 | 3 = 1, origin: { x?: number; y?: number } = {}) {
  if (reduce()) return;
  ensure();
  const W = canvas!.width, H = canvas!.height, dpr = devicePixelRatio;
  const n = power === 3 ? 340 : power === 2 ? 220 : 120;
  const ox = (origin.x ?? 0.5) * W, oy = (origin.y ?? 0.62) * H;
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1;
    parts.push({ x: ox + side * W * 0.04, y: oy, vx: side * (3 + Math.random() * 14) * dpr, vy: -(10 + Math.random() * (power > 1 ? 22 : 16)) * dpr, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, w: (6 + Math.random() * 8) * dpr, h: (10 + Math.random() * 12) * dpr, c: COLORS[i % COLORS.length], life: 0 });
  }
  if (!running) { running = true; requestAnimationFrame(tick); }
}

function tick() {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const g = 0.5 * devicePixelRatio;
  parts = parts.filter(p => p.y < canvas!.height + 40 && p.life < 360);
  for (const p of parts) {
    p.vy += g; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life++;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.life * 0.15)); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
  }
  if (parts.length) requestAnimationFrame(tick);
  else { running = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
}
