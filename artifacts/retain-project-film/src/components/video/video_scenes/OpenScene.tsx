import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';
import { Rule, Words, EASE } from '../kit';

export function OpenScene() {
  const [phase, setPhase] = useState(0);
  useSceneTimer([{ time: 3800, callback: () => setPhase(1) }, { time: 5300, callback: () => setPhase(2) }]);
  // 40x25 = 1000 dots, each representing 10 customers; ~1 in 5 exited
  const dots = useMemo(() => Array.from({ length: 1000 }, (_, i) => ((i * 7919) % 1000) < 204), []);
  return (
    <motion.div className="absolute inset-0 grain" style={{ background: 'var(--navy)' }}
      initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }}>
      <div className="absolute" style={{ left: '7vw', top: '17vh', width: '46vw' }}>
        <motion.div className="eyebrow" style={{ color: 'var(--brass-hi)', fontSize: '1.05vw' }}
          initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, ease: EASE }}>
          Retain · Banking Intelligence
        </motion.div>
        <h1 className="serif" style={{ color: 'var(--ivory)', fontSize: '6.2vw', lineHeight: 1.0, margin: '3vh 0 0' }}>
          <Words text="Who left —" delay={0.4} /><br />
          <Words text="and who is" delay={0.8} /><br />
          <span style={{ fontStyle: 'italic', color: 'var(--brass-hi)' }}><Words text="quietly drifting?" delay={1.15} /></span>
        </h1>
        <Rule delay={2.3} style={{ marginTop: '5vh', width: phase >= 2 ? '86vw' : '30vw', transition: 'width 0.7s' }} />
        <motion.div className="mono" style={{ color: 'var(--sand)', fontSize: '1.15vw', marginTop: '2.4vh' }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.8, duration: 0.8 }}>
          An analysis of 10,000 bank customers
        </motion.div>
      </div>
      <motion.div className="absolute" style={{ right: '6vw', top: '50%', translateY: '-50%', display: 'grid', gridTemplateColumns: 'repeat(40, 0.78vw)', gap: '0.27vw' }}
        initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: phase >= 2 ? 1.08 : 1 }} transition={{ duration: 1.4, delay: 0.9, ease: EASE }}>
        {dots.map((exit, i) => (
          <div key={i} style={{ width: '0.78vw', height: '0.78vw', borderRadius: '50%',
            background: phase >= 1 && exit ? 'var(--risk)' : 'hsl(40 25% 86% / 0.22)', transition: `background 0.5s ${((i % 40) * 0.012).toFixed(3)}s` }} />
        ))}
      </motion.div>
      <motion.div className="mono absolute" style={{ right: '6vw', bottom: '9vh', color: 'var(--sand)', fontSize: '1vw' }}
        initial={{ opacity: 0 }} animate={{ opacity: phase >= 1 ? 1 : 0 }} transition={{ duration: 0.6 }}>
        <span style={{ color: 'var(--risk)' }}>●</span> exited &nbsp; ● = 10 customers
      </motion.div>
    </motion.div>
  );
}
