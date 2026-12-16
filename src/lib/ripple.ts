/**
 * The animated background: one full-screen WebGL fragment shader.
 * Four fields (ripple arcs, iridescent corner bands, centre glow, liquid flow) are mixed by
 * weights and coloured through a four-stop palette ramp, with film grain on top.
 * Palette and weights ease between scenes, and pulse() flares the brightness on a reveal.
 */
import type { PaletteName } from '../content/awards';
import type { BgMode } from '../content/show';
import { MODES, PALETTES, hexToRgb } from './palette';

const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision mediump float;
uniform vec2 R;uniform float T,K;uniform vec3 A,B,C,D;uniform vec4 M;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec3 ramp(float v){vec3 c=vec3(.035,.035,.045);
c=mix(c,A,smoothstep(.06,.32,v));c=mix(c,B,smoothstep(.32,.56,v));c=mix(c,C,smoothstep(.56,.8,v));return mix(c,D,smoothstep(.8,1.,v));}
void main(){
float m=min(R.x,R.y);vec2 p=(gl_FragCoord.xy-.5*R)/m;float hy=.5*R.y/m;
vec2 q=vec2(p.x*.6,abs(p.y)-hy-.1);float d=length(q);
float rip=.95*pow(.5+.5*cos(d*22.-T*1.2),1.5)*smoothstep(.85,0.,d);
float s1=p.y-hy*.68-.2*sin(p.x*1.6+T*.21)-.3*p.x;
float s2=p.y+hy*.68+.2*sin(p.x*1.3-T*.18+1.7)-.3*p.x;
float band=max(exp(-s1*s1*15.)*(.62+.38*cos(s1*30.+T*.7)),exp(-s2*s2*15.)*(.62+.38*cos(s2*30.-T*.6)));
float g=.42*exp(-dot(p,p)*3.6)+.55*exp(-pow(p.y+hy,2.)*6.)+.28*exp(-pow(p.y-hy,2.)*9.);
vec2 w=p+.28*vec2(sin(p.y*2.3+T*.23),cos(p.x*1.9-T*.19));
float f=.5+.5*sin(w.x*2.4+w.y*1.6+T*.17+.8*sin(w.y*3.1-T*.11));
float flow=pow(f,3.2)*smoothstep(.12,.85,length(p*vec2(.8,1.2)));
float v=(M.x*rip+M.y*band+M.z*g+M.w*flow)*(1.-.55*exp(-p.y*p.y*5.)*exp(-p.x*p.x*1.1))*K;
vec3 c=ramp(v);c+=(h(gl_FragCoord.xy+fract(T))-.5)*.045;
gl_FragColor=vec4(c,1.);}`;

interface Program { gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null> }

function setup(canvas: HTMLCanvasElement, preserve = false): Program | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: preserve, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (t: number, src: string) => { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u: Program['u'] = {};
  for (const n of ['R', 'T', 'K', 'A', 'B', 'C', 'D', 'M']) u[n] = gl.getUniformLocation(pr, n);
  return { gl, u };
}

function draw(p: Program, w: number, h: number, t: number, k: number, pal: number[], m: number[]) {
  const { gl, u } = p;
  gl.viewport(0, 0, w, h);
  gl.uniform2f(u.R, w, h);
  gl.uniform1f(u.T, t);
  gl.uniform1f(u.K, k);
  (['A', 'B', 'C', 'D'] as const).forEach((n, i) => gl.uniform3f(u[n], pal[i * 3], pal[i * 3 + 1], pal[i * 3 + 2]));
  gl.uniform4f(u.M, m[0], m[1], m[2], m[3]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const palArray = (name: PaletteName) => PALETTES[name].ramp.flatMap(hexToRgb);

export class Ripple {
  private p: Program | null;
  private raf = 0;
  private t = Math.random() * 40;
  private last = performance.now();
  private pal: number[];
  private palTo: number[];
  private m: number[];
  private mTo: number[];
  private k = 1;
  private kTo = 1;
  private frameSkip: number;
  private frame = 0;
  private reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private canvas: HTMLCanvasElement, palette: PaletteName, mode: BgMode, private opts: { maxSide?: number; lowPower?: boolean } = {}) {
    this.p = setup(canvas);
    this.pal = palArray(palette); this.palTo = this.pal.slice();
    this.m = [...MODES[mode]]; this.mTo = this.m.slice();
    this.frameSkip = opts.lowPower ? 2 : 1;
    if (!this.p) canvas.style.background = cssFallback(palette);
    this.resize();
  }

  get ok() { return !!this.p; }

  resize = () => {
    const max = this.opts.maxSide ?? 1100;
    const r = this.canvas.getBoundingClientRect();
    const sc = Math.min(1, max / Math.max(r.width || 1, r.height || 1));
    this.canvas.width = Math.max(2, Math.round((r.width || innerWidth) * sc));
    this.canvas.height = Math.max(2, Math.round((r.height || innerHeight) * sc));
  };

  set(palette: PaletteName, mode: BgMode) {
    this.palTo = palArray(palette);
    this.mTo = [...MODES[mode]];
    if (!this.p) this.canvas.style.background = cssFallback(palette);
  }

  /** Flare the background, e.g. on a winner reveal. */
  pulse(amount = 0.45) { this.k = 1 + amount; }

  start() {
    const loop = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
      this.last = now;
      if (!this.reduce) this.t = (this.t + dt) % 2000;
      const e = 1 - Math.exp(-dt * 2.2);
      for (let i = 0; i < 12; i++) this.pal[i] += (this.palTo[i] - this.pal[i]) * e;
      for (let i = 0; i < 4; i++) this.m[i] += (this.mTo[i] - this.m[i]) * e;
      this.k += (this.kTo - this.k) * (1 - Math.exp(-dt * 1.6));
      if (this.p && this.frame++ % this.frameSkip === 0) draw(this.p, this.canvas.width, this.canvas.height, this.t, this.k, this.pal, this.m);
      this.raf = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(loop);
  }

  stop() { cancelAnimationFrame(this.raf); }
}

let artCanvas: HTMLCanvasElement | null = null;
let artProgram: Program | null = null;
const artCache = new Map<string, string | null>();

/** One still frame of the background as a PNG data URL (for award cards). Shares one WebGL context. */
export function renderArt(palette: PaletteName, mode: BgMode, width: number, height: number, seed: number): string | null {
  const key = `${palette}|${mode}|${width}x${height}|${seed}`;
  if (artCache.has(key)) return artCache.get(key)!;
  if (!artCanvas) { artCanvas = document.createElement('canvas'); artProgram = setup(artCanvas, true); }
  let url: string | null = null;
  if (artProgram) {
    artCanvas.width = width; artCanvas.height = height;
    draw(artProgram, width, height, seed, 1.08, palArray(palette), [...MODES[mode]]);
    url = artCanvas.toDataURL('image/png');
  }
  artCache.set(key, url);
  return url;
}

export function cssFallback(palette: PaletteName) {
  const r = PALETTES[palette].ramp;
  return `radial-gradient(70% 45% at 50% 0%,${r[3]},${r[2]} 20%,${r[1]} 38%,${r[0]} 55%,#09090b 75%),radial-gradient(70% 45% at 50% 100%,${r[2]},${r[1]} 25%,${r[0]} 45%,#09090b 70%),#09090b`;
}
