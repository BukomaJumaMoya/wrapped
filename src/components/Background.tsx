import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import type { PaletteName } from '../content/awards';
import type { BgMode } from '../content/show';
import { Ripple } from '../lib/ripple';

const Ctx = createContext<{ pulse: (amount?: number) => void }>({ pulse: () => {} });
export const useBackground = () => useContext(Ctx);

/** Full-screen animated background plus film grain. Children can call useBackground().pulse(). */
export function Background({ palette, mode, lowPower, children }: { palette: PaletteName; mode: BgMode; lowPower?: boolean; children?: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rip = useRef<Ripple | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const r = new Ripple(ref.current, palette, mode, { maxSide: lowPower ? 520 : 1100, lowPower });
    rip.current = r;
    r.start();
    addEventListener('resize', r.resize);
    return () => { r.stop(); removeEventListener('resize', r.resize); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { rip.current?.set(palette, mode); }, [palette, mode]);

  return (
    <Ctx.Provider value={{ pulse: a => rip.current?.pulse(a) }}>
      <canvas ref={ref} className="bg-canvas" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      {children}
    </Ctx.Provider>
  );
}
