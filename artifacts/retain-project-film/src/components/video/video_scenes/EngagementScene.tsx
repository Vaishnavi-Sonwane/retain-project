import { motion } from 'framer-motion';
import { Odometer, Rise, Words, EASE } from '../kit';

const MAX = 32;
function Col({ label, rate, n, color, delay }: { label: string; rate: number; n: string; color: string; delay: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', width: '13vw' }}>
      <div className="mono" style={{ fontSize: '3.6vw', color, fontWeight: 500 }}><Odometer to={rate} decimals={2} delay={delay} duration={1.4} suffix="%" /></div>
      <motion.div style={{ width: '100%', height: `${(rate / MAX) * 100 * 0.78}%`, background: color, transformOrigin: 'bottom', marginTop: '1.5vh', borderRadius: '0.3vw 0.3vw 0 0' }}
        initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 1.4, delay, ease: EASE }} />
      <div style={{ marginTop: '1.6vh', fontSize: '1.7vw', fontWeight: 600, color: 'var(--ink)' }}>{label}</div>
      <div className="mono" style={{ fontSize: '1vw', color: 'var(--muted)' }}>n = {n}</div>
    </div>
  );
}

export function EngagementScene() {
  return (
    <motion.div className="absolute inset-0 grain" style={{ background: 'var(--ivory)' }}
      initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '-30%', opacity: 0, transition: { duration: 0.6 } }} transition={{ duration: 0.8, ease: EASE }}>
      <div className="absolute" style={{ left: '7vw', top: '14vh', width: '36vw' }}>
        <div className="eyebrow" style={{ color: 'var(--muted)', fontSize: '1vw' }}>02 · Engagement</div>
        <h2 className="serif" style={{ fontSize: '4.6vw', lineHeight: 1.02, color: 'var(--ink)', margin: '2.5vh 0 0' }}>
          <Words text="Inactive members left" delay={0.3} /><br />
          <span style={{ fontStyle: 'italic', color: 'var(--risk)' }}><Words text="almost twice as often." delay={0.7} /></span>
        </h2>
        <Rise delay={4.2}>
          <div style={{ marginTop: '6vh', display: 'flex', alignItems: 'baseline', gap: '1.2vw' }}>
            <span className="serif" style={{ fontSize: '8vw', color: 'var(--brass)', lineHeight: 1 }}>1.88×</span>
            <span style={{ fontSize: '1.3vw', color: 'var(--muted)', maxWidth: '14vw' }}>inactive ÷ active churn rate</span>
          </div>
        </Rise>
        <Rise delay={4.9}>
          <div style={{ marginTop: '3vh', fontSize: '1.25vw', color: 'var(--muted)', borderLeft: '3px solid var(--brass)', paddingLeft: '1vw' }}>
            Observed association in a static snapshot. It describes who left, not why.
          </div>
        </Rise>
      </div>
      <div className="absolute" style={{ right: '9vw', top: '14vh', bottom: '14vh', display: 'flex', gap: '5vw', alignItems: 'flex-end', borderBottom: '2px solid var(--ink)' }}>
        <Col label="Active" rate={14.27} n="5,151" color="var(--teal)" delay={1.2} />
        <Col label="Inactive" rate={26.85} n="4,849" color="var(--risk)" delay={1.8} />
      </div>
    </motion.div>
  );
}
