import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';
import { Rule, EASE } from '../kit';

const RECS = [
  ['Reach the retained, inactive premium.', 'Ask before you sell.'],
  ['Pilot second products', 'with randomized holdouts.'],
  ['Investigate 3–4 product cohorts.', 'Don’t assume deeper is better.'],
];

export function CloseScene() {
  const [lock, setLock] = useState(false);
  useSceneTimer([{ time: 3700, callback: () => setLock(true) }]);
  return (
    <motion.div className="absolute inset-0 grain" style={{ background: 'var(--navy)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.5 } }} transition={{ duration: 0.6 }}>
      <AnimatePresence mode="popLayout">
        {!lock ? (
          <motion.div key="recs" className="absolute" style={{ left: '7vw', top: '16vh', right: '7vw' }} exit={{ opacity: 0, y: -40, transition: { duration: 0.5 } }}>
            <div className="eyebrow" style={{ color: 'var(--brass-hi)', fontSize: '1vw', marginBottom: '4vh' }}>06 · Engagement-driven next steps</div>
            {RECS.map(([a, b], i) => (
              <motion.div key={a} style={{ display: 'flex', gap: '2.4vw', alignItems: 'baseline', padding: '2.6vh 0', borderTop: '1px solid hsl(212 30% 24%)' }}
                initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.3 + i * 0.7, ease: EASE }}>
                <span className="mono" style={{ fontSize: '1.2vw', color: 'var(--brass-hi)' }}>0{i + 1}</span>
                <span className="serif" style={{ fontSize: '3.5vw', color: 'var(--ivory)' }}>{a} <em style={{ color: 'var(--sand)', opacity: 0.7 }}>{b}</em></span>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div key="lock" className="absolute inset-0" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
            <motion.div className="serif" style={{ fontSize: '13vw', color: 'var(--ivory)', lineHeight: 1 }}
              initial={{ scale: 1.15, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: EASE }}>
              Retain
            </motion.div>
            <div className="eyebrow" style={{ color: 'var(--brass-hi)', fontSize: '1.1vw', marginTop: '1vh' }}>Banking Intelligence</div>
            <Rule delay={0.5} style={{ width: '40vw', marginTop: '4vh' }} />
            <motion.div className="mono" style={{ color: 'var(--sand)', fontSize: '1.1vw', marginTop: '3vh', opacity: 0.8 }}
              initial={{ opacity: 0 }} animate={{ opacity: 0.8 }} transition={{ delay: 1.1, duration: 0.8 }}>
              Observed patterns · 2025 snapshot · no causal or predictive claims
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
