import { motion, type Variants } from 'framer-motion';
import { Fragment } from 'react';
import type { MotionStyle } from 'framer-motion';
type CSSProperties = MotionStyle;

const ease = [0.16, 1, 0.3, 1] as const;

const word: Variants = {
  hidden: {},
  show: (d: number) => ({ transition: { staggerChildren: 0.024, delayChildren: d } })
};
const letter: Variants = {
  hidden: { y: '115%', rotate: 7, opacity: 0 },
  show: { y: '0%', rotate: 0, opacity: 1, transition: { duration: 0.75, ease } }
};

/**
 * Wrapped-style headline: every letter rises out of a mask, word by word.
 * Use "|" in text for a line break.
 */
export function Kinetic({ text, as = 'h2', className = 'd h2', delay = 0, style }: { text: string; as?: 'h1' | 'h2' | 'h3' | 'p'; className?: string; delay?: number; style?: CSSProperties }) {
  const Tag = motion[as];
  const lines = text.split('|');
  let wi = 0;
  return (
    <Tag className={className} style={style} aria-label={text.replace(/\|/g, ' ')} initial="hidden" animate="show">
      {lines.map((line, li) => (
        <span key={li} className="k-line" aria-hidden="true">
          {line.trim().split(' ').map((w, i) => {
            const d = delay + wi++ * 0.07;
            return (
              <Fragment key={i}>
                {i > 0 && ' '}
                <motion.span className="k-word" variants={word} custom={d}>
                  {[...w].map((ch, ci) => <motion.span key={ci} className="k-ch" variants={letter}>{ch}</motion.span>)}
                </motion.span>
              </Fragment>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}

/** Simple fade-and-rise for supporting text. */
export function Rise({ children, delay = 0, className, style, as = 'p' }: { children: React.ReactNode; delay?: number; className?: string; style?: CSSProperties; as?: 'p' | 'div' }) {
  const Tag = motion[as];
  return (
    <Tag className={className} style={style} initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: 0.8, delay, ease }}>
      {children}
    </Tag>
  );
}
