import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSceneTimer } from '@/lib/video';
import { Words, EASE } from '../kit';

const FEATURES = [
  ['Engagement filters', 'Active · inactive · all'],
  ['Geography & product filters', 'Slice any cohort'],
  ['Balance & salary thresholds', 'Set your own premium line'],
  ['At-risk search + CSV export', 'Retained customers only'],
  ['Relationship score', 'Descriptive heuristic, 0–100 — not a validated prediction'],
  ['Research & executive reports', 'Methodology and limits included'],
];
const NAV = ['Overview', 'Engagement', 'Products', 'Premium', 'At-risk', 'Relationship', 'Reports'];
const BARS = [27.71, 7.58, 82.71, 100];

export function DashboardScene() {
  const [f, setF] = useState(0);
  useSceneTimer(FEATURES.map((_, i) => ({ time: 1200 + i * 1350, callback: () => setF(i) })));
  return (
    <motion.div className="absolute inset-0 grain" style={{ background: 'var(--ivory)' }}
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ opacity: 0, transition: { duration: 0.6 } }} transition={{ duration: 0.8, ease: EASE }}>
      <div className="absolute" style={{ left: '6vw', top: '12vh', width: '28vw' }}>
        <div className="eyebrow" style={{ color: 'var(--muted)', fontSize: '1vw' }}>05 · The dashboard</div>
        <h2 className="serif" style={{ fontSize: '4vw', lineHeight: 1.02, color: 'var(--ink)', margin: '2vh 0 5vh' }}>
          <Words text="Every figure," delay={0.2} /><br /><span style={{ fontStyle: 'italic', color: 'var(--teal)' }}><Words text="recomputed live." delay={0.5} /></span>
        </h2>
        <div style={{ position: 'relative', height: '24vh' }}>
          <AnimatePresence mode="popLayout">
            <motion.div key={f} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.5, ease: EASE }}>
              <div className="mono" style={{ fontSize: '1vw', color: 'var(--brass)' }}>{String(f + 1).padStart(2, '0')} / 06</div>
              <div style={{ fontSize: '2.3vw', fontWeight: 600, color: 'var(--ink)', marginTop: '1vh', lineHeight: 1.1 }}>{FEATURES[f][0]}</div>
              <div style={{ fontSize: '1.3vw', color: 'var(--muted)', marginTop: '1vh' }}>{FEATURES[f][1]}</div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <motion.div className="absolute" style={{ left: '38vw', top: '10vh', width: '58vw', height: '80vh', borderRadius: '0.8vw', overflow: 'hidden', display: 'flex', boxShadow: '0 30px 80px hsl(212 38% 13% / 0.18)', border: '1px solid var(--line)' }}
        initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1.03, opacity: 1 }} transition={{ duration: 9, ease: 'linear', opacity: { duration: 0.8 } }}>
        <div style={{ width: '11vw', background: 'var(--navy)', padding: '3vh 1.2vw', color: 'var(--sand)' }}>
          <div className="serif" style={{ fontSize: '1.9vw', color: 'var(--ivory)' }}>Retain</div>
          <div className="eyebrow" style={{ fontSize: '0.55vw', color: 'var(--brass-hi)', marginBottom: '3vh' }}>Banking intelligence</div>
          {NAV.map((n, i) => (
            <div key={n} style={{ fontSize: '0.9vw', padding: '1vh 0.6vw', borderRadius: '0.3vw', marginBottom: '0.4vh',
              background: i === Math.min(f + 1, 6) ? 'var(--navy-2)' : 'transparent', color: i === Math.min(f + 1, 6) ? 'var(--brass-hi)' : undefined, transition: 'all .4s' }}>{n}</div>
          ))}
        </div>
        <div style={{ flex: 1, background: 'var(--ivory)', padding: '3vh 2vw' }}>
          <div style={{ display: 'flex', gap: '0.6vw', marginBottom: '2.4vh' }}>
            {['Active', 'All geographies', '1–4 products', '≥ 100,000'].map((c, i) => (
              <div key={c} style={{ fontSize: '0.8vw', padding: '0.6vh 0.8vw', borderRadius: 99, border: '1px solid var(--line)',
                background: (f === 0 && i === 0) || (f === 1 && (i === 1 || i === 2)) || (f === 2 && i === 3) ? 'var(--teal)' : 'var(--card)',
                color: (f === 0 && i === 0) || (f === 1 && (i === 1 || i === 2)) || (f === 2 && i === 3) ? 'var(--ivory)' : 'var(--ink)', transition: 'all .4s' }}>{c}</div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: 1, background: 'var(--line)', border: '1px solid var(--line)', borderRadius: '0.4vw', overflow: 'hidden' }}>
            <div style={{ background: 'var(--card)', padding: '2vh 1.2vw' }}>
              <div className="eyebrow" style={{ fontSize: '0.55vw', color: 'var(--muted)' }}>Observed churn</div>
              <div className="mono" style={{ fontSize: '3.4vw', color: 'var(--risk)' }}>20.37%</div>
            </div>
            <div style={{ background: 'var(--card)', padding: '2vh 1.2vw' }}>
              <div className="eyebrow" style={{ fontSize: '0.55vw', color: 'var(--muted)' }}>Engagement ratio</div>
              <div className="mono" style={{ fontSize: '2.2vw', color: 'var(--ink)' }}>1.88×</div>
            </div>
            <div style={{ background: 'var(--card)', padding: '2vh 1.2vw', outline: f === 4 ? '2px solid var(--brass)' : 'none', outlineOffset: -2, transition: 'all .4s' }}>
              <div className="eyebrow" style={{ fontSize: '0.55vw', color: 'var(--muted)' }}>Relationship index</div>
              <div className="mono" style={{ fontSize: '2.2vw', color: 'var(--brass)' }}>52.8</div>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1vw', marginTop: '2vh' }}>
            <div style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: '0.4vw', padding: '1.6vh 1vw', height: '30vh', display: 'flex', alignItems: 'flex-end', gap: '1vw' }}>
              {BARS.map((b, i) => (
                <motion.div key={i} style={{ flex: 1, height: `${b * 0.85}%`, background: i === 1 ? 'var(--teal)' : i > 1 ? 'var(--risk)' : 'var(--brass)', transformOrigin: 'bottom', borderRadius: '0.2vw 0.2vw 0 0' }}
                  initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 1, delay: 0.9 + i * 0.15, ease: EASE }} />
              ))}
            </div>
            <div style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: '0.4vw', padding: '1.6vh 1vw', height: '30vh', outline: f === 3 ? '2px solid var(--teal)' : 'none', outlineOffset: -2, transition: 'all .4s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75vw', color: 'var(--muted)', marginBottom: '1vh' }}>
                <span>At-risk · retained</span><span style={{ color: 'var(--teal)', fontWeight: 600 }}>Export CSV</span>
              </div>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.9vh 0', borderTop: '1px solid var(--line)', fontSize: '0.75vw' }}>
                  <span className="mono" style={{ color: 'var(--ink)' }}>#15{(6081 + i * 3517) % 9000 + 1000}</span>
                  <span style={{ width: `${30 + ((i * 17) % 40)}%`, height: '0.6vh', alignSelf: 'center', background: 'var(--teal-soft)', borderRadius: 9 }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
