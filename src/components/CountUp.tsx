import { animate, useMotionValue, useTransform, motion } from 'framer-motion';
import { useEffect } from 'react';

export function CountUp({ to, duration = 1.8, delay = 0.2, className }: { to: number; duration?: number; delay?: number; className?: string }) {
  const v = useMotionValue(0);
  const text = useTransform(v, n => Math.round(n).toLocaleString('en-US'));
  useEffect(() => {
    const c = animate(v, to, { duration, delay, ease: [0.16, 1, 0.3, 1] });
    return () => c.stop();
  }, [to, duration, delay, v]);
  return <motion.span className={className}>{text}</motion.span>;
}
