import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';
import { Odometer, Rise, Rule, EASE } from '../kit';

const checks = ['Single 2025 snapshot', '0 missing values', '0 duplicate customer IDs', 'Binary fields consistent'];

export function SnapshotScene() {
  const [phase, setPhase] = useState(0);
  useSceneTimer([{ time: 4700, callback: () => setPhase(1) }]);
  return (
    <motion.div className="absolute inset-0 grain" style={{ background: 'var(--ivory)' }}
      initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }} transition={{ duration: 0.8, ease: EASE }}>
      <div className="absolute" style={{ left: '7vw', top: '14vh', width: '52vw' }}>
        <div className="eyebrow" style={{ color: 'var(--muted)', fontSize: '1vw' }}>01 · The sample</div>
        <div style={{ position: 'relative', height: '20vw', marginTop: '2vh' }}>
          <AnimatePresence mode="popLayout">
            {phase === 0 ? (
              <motion.div key="n" className="mono" style={{ fontSize: '15vw', lineHeight: 1, color: 'var(--ink)', fontWeight: 500 }}
                exit={{ y: '-40%', opacity: 0, transition: { duration: 0.5 } }}>
                <Odometer to={10000} delay={0.5} duration={2} />
              </motion.div>
            ) : (
              <motion.div key="x" className="mono" style={{ fontSize: '15vw', lineHeight: 1, color: 'var(--risk)', fontWeight: 500 }}
                initial={{ y: '40%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: EASE }}>
                <Odometer from={0} to={20.37} decimals={2} duration={1.1} suffix="%" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="serif" style={{ fontSize: '2.8vw', color: 'var(--ink)', marginTop: '1vh' }}>
          {phase === 0 ? <>customers, one row each.</> : <><span className="mono" style={{ fontSize: '2.2vw' }}>2,037</span> historical exits.</>}
        </div>
        <div style={{ marginTop: '5vh', width: '48vw', height: '1.4vw', borderRadius: 99, overflow: 'hidden', background: 'hsl(40 20% 88%)', display: 'flex' }}>
          <motion.div style={{ background: 'var(--teal)', height: '100%', width: '79.63%', transformOrigin: 'left' }}
            initial={{ scaleX: 0 }} animate={{ scaleX: phase ? 1 : 0 }} transition={{ duration: 1.1, ease: EASE }} />
          <motion.div style={{ background: 'var(--risk)', height: '100%', width: '20.37%', transformOrigin: 'left' }}
            initial={{ scaleX: 0 }} animate={{ scaleX: phase ? 1 : 0 }} transition={{ duration: 0.6, delay: 0.9, ease: EASE }} />
        </div>
        <motion.div className="mono" style={{ display: 'flex', justifyContent: 'space-between', width: '48vw', fontSize: '1.1vw', marginTop: '1.2vh' }}
          animate={{ opacity: phase ? 1 : 0 }}>
          <span style={{ color: 'var(--teal)' }}>Retained 79.63%</span><span style={{ color: 'var(--risk)' }}>Exited 20.37%</span>
        </motion.div>
      </div>
      <div className="absolute" style={{ right: '7vw', top: '22vh', width: '28vw' }}>
        <div className="eyebrow" style={{ color: 'var(--muted)', fontSize: '0.95vw' }}>Data validation</div>
        <Rule delay={0.6} color="var(--line)" style={{ marginTop: '1.5vh' }} />
        {checks.map((c, i) => (
          <Rise key={c} delay={1.0 + i * 0.55} y={16}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1vw', padding: '2.2vh 0', borderBottom: '1px solid var(--line)', fontSize: '1.6vw', color: 'var(--ink)' }}>
              <span style={{ width: '1.7vw', height: '1.7vw', borderRadius: '50%', background: 'var(--teal)', color: 'var(--ivory)', display: 'grid', placeItems: 'center', fontSize: '1vw' }}>✓</span>
              {c}
            </div>
          </Rise>
        ))}
      </div>
    </motion.div>
  );
}
