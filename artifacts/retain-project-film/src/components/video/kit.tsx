import { useEffect, useState } from 'react';
import { motion, animate } from 'framer-motion';

export const EASE = [0.2, 0.7, 0.2, 1] as const;

export function Odometer({ to, from = 0, decimals = 0, delay = 0, duration = 1.6, suffix = '' }: {
  to: number; from?: number; decimals?: number; delay?: number; duration?: number; suffix?: string;
}) {
  const [v, setV] = useState(from);
  useEffect(() => {
    const c = animate(from, to, { duration, delay, ease: EASE, onUpdate: setV });
    return () => c.stop();
  }, [from, to, delay, duration]);
  return <>{v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</>;
}

export function Rule({ delay = 0, color = 'var(--brass)', className = '', style }: {
  delay?: number; color?: string; className?: string; style?: React.CSSProperties;
}) {
  return (
    <motion.div className={`dash ${className}`} style={{ color, transformOrigin: 'left', ...style }}
      initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.1, delay, ease: EASE }} />
  );
}

export function Rise({ children, delay = 0, y = 30, className = '', style }: {
  children: React.ReactNode; delay?: number; y?: number; className?: string; style?: React.CSSProperties;
}) {
  return (
    <motion.div className={className} style={style} initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay, ease: EASE }}>{children}</motion.div>
  );
}

export function Words({ text, delay = 0, stagger = 0.09, className = '', style }: {
  text: string; delay?: number; stagger?: number; className?: string; style?: React.CSSProperties;
}) {
  return (
    <span className={className} style={style}>
      {text.split(' ').map((w, i) => (
        <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.12em', marginBottom: '-0.12em' }}>
          <motion.span style={{ display: 'inline-block' }} initial={{ y: '110%' }} animate={{ y: 0 }}
            transition={{ duration: 0.75, delay: delay + i * stagger, ease: EASE }}>{w}&nbsp;</motion.span>
        </span>
      ))}
    </span>
  );
}

export const sceneShell = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.5 } },
  exit: { opacity: 0, transition: { duration: 0.5 } },
};
