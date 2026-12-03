import { motion } from 'framer-motion';
import { Odometer, Rise, Words, EASE } from '../kit';

const rows = [
  { label: '1 product', n: '5,084', rate: 27.71, color: 'var(--brass)' },
  { label: '2 products', n: '4,590', rate: 7.58, color: 'var(--teal)' },
  { label: '3 products', n: '266', rate: 82.71, color: 'var(--risk)' },
  { label: '4 products', n: '60', rate: 100.0, color: 'var(--risk)' },
];

export function ProductsScene() {
  return (
    <motion.div className="absolute inset-0 grain" style={{ background: 'var(--card)' }}
      initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }} transition={{ duration: 0.7, ease: EASE }}>
      <div className="absolute" style={{ left: '7vw', top: '11vh', right: '7vw' }}>
        <div className="eyebrow" style={{ color: 'var(--muted)', fontSize: '1vw' }}>03 · Product count</div>
        <h2 className="serif" style={{ fontSize: '4.4vw', lineHeight: 1.02, color: 'var(--ink)', margin: '2vh 0 0' }}>
          <Words text="More products" delay={0.2} /><span style={{ fontStyle: 'italic', color: 'var(--risk)' }}><Words text="≠ more loyalty." delay={0.45} /></span>
        </h2>
      </div>
      <div className="absolute" style={{ left: '7vw', right: '7vw', top: '36vh' }}>
        {rows.map((r, i) => (
          <div key={r.label} style={{ display: 'grid', gridTemplateColumns: '13vw 1fr 10vw', alignItems: 'center', gap: '1.5vw', height: '8.4vh', borderBottom: '1px solid var(--line)' }}>
            <div>
              <div style={{ fontSize: '1.5vw', fontWeight: 600, color: 'var(--ink)' }}>{r.label}</div>
              <div className="mono" style={{ fontSize: '0.9vw', color: 'var(--muted)' }}>n = {r.n}</div>
            </div>
            <motion.div style={{ height: '3.6vh', width: `${r.rate}%`, background: r.color, transformOrigin: 'left', borderRadius: '0 0.3vw 0.3vw 0' }}
              initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.1, delay: 0.8 + i * 0.3, ease: EASE }} />
            <div className="mono" style={{ fontSize: '2.2vw', color: r.color, textAlign: 'right', fontWeight: 500 }}>
              <Odometer to={r.rate} decimals={2} delay={0.8 + i * 0.3} duration={1.1} suffix="%" />
            </div>
          </div>
        ))}
      </div>
      <Rise delay={3.0} className="absolute" style={{ left: '7vw', bottom: '7vh', right: '7vw' }}>
        <div style={{ fontSize: '1.35vw', color: 'var(--ink)', borderLeft: '3px solid var(--teal)', paddingLeft: '1vw' }}>
          Two products show the lowest observed churn — <span style={{ color: 'var(--muted)' }}>not proof that cross-selling prevents it.</span>
        </div>
      </Rise>
    </motion.div>
  );
}
