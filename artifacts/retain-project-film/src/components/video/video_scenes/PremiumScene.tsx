import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';
import { Odometer, Rise, Rule, EASE } from '../kit';

export function PremiumScene() {
  const [split, setSplit] = useState(false);
  useSceneTimer([{ time: 2600, callback: () => setSplit(true) }]);
  return (
    <motion.div className="absolute inset-0 grain" style={{ background: 'var(--navy)' }}
      initial={{ clipPath: 'circle(0% at 50% 50%)' }} animate={{ clipPath: 'circle(80% at 50% 50%)' }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }} transition={{ duration: 0.9, ease: EASE }}>
      <div className="absolute" style={{ left: '7vw', top: '12vh' }}>
        <div className="eyebrow" style={{ color: 'var(--brass-hi)', fontSize: '1vw' }}>04 · Premium, inactive · balance ≥ 100,000</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '2vw', marginTop: '2vh' }}>
          <span className="mono" style={{ fontSize: '10vw', color: 'var(--ivory)', lineHeight: 1, fontWeight: 500 }}><Odometer to={2356} delay={0.5} duration={1.6} /></span>
          <span className="serif" style={{ fontSize: '3vw', color: 'var(--sand)', fontStyle: 'italic' }}>high-balance customers, not active</span>
        </div>
        <Rule delay={1.4} style={{ width: '86vw', marginTop: '3vh' }} />
      </div>
      <div className="absolute" style={{ left: '7vw', right: '7vw', top: '52vh', height: '26vh', display: 'flex', gap: '1vw' }}>
        <motion.div style={{ flex: 1584, background: 'var(--teal)', borderRadius: '0.4vw', padding: '2.6vh 2vw', color: 'var(--ivory)', originX: 0 }}
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1, delay: 1.6, ease: EASE }}>
          <motion.div animate={{ opacity: split ? 1 : 0 }} transition={{ duration: 0.6 }}>
            <div className="mono" style={{ fontSize: '4.6vw', fontWeight: 500, lineHeight: 1 }}>1,584</div>
            <div style={{ fontSize: '1.6vw', marginTop: '1.4vh', fontWeight: 600 }}>Retained — outreach candidates</div>
            <div style={{ fontSize: '1.1vw', opacity: 0.8, marginTop: '0.6vh' }}>Still customers. Ask about friction before offering anything.</div>
          </motion.div>
        </motion.div>
        <motion.div style={{ flex: 772, border: '1.5px dashed hsl(40 25% 86% / 0.4)', borderRadius: '0.4vw', padding: '2.6vh 2vw', color: 'var(--sand)' }}
          initial={{ opacity: 0 }} animate={{ opacity: split ? 1 : 0 }} transition={{ duration: 0.7, ease: EASE }}>
          <div className="mono" style={{ fontSize: '4.6vw', fontWeight: 500, lineHeight: 1 }}>772</div>
          <div style={{ fontSize: '1.6vw', marginTop: '1.4vh', fontWeight: 600 }}>Historically exited</div>
          <div style={{ fontSize: '1.1vw', opacity: 0.75, marginTop: '0.6vh' }}>Kept separate — not reachable.</div>
        </motion.div>
      </div>
      <Rise delay={4.2} className="absolute mono" style={{ left: '7vw', bottom: '7vh', fontSize: '1vw', color: 'hsl(40 25% 86% / 0.6)' }}>
        Display currency EUR is an assumption, not verified source metadata.
      </Rise>
    </motion.div>
  );
}
