import { useState, useRef } from 'react'
import { motion, useInView } from 'framer-motion'

/* ─── Constants ─────────────────────────────────── */

const FEATURES = [
  {
    n: '01',
    code: 'ECS',
    title: 'Energy-Curve Scheduling',
    body: 'Hard tasks land at your peak. Admin fills the dips. The AI reads your energy curve and places work where it belongs.',
    tags: ['AI', 'ADAPTIVE'],
  },
  {
    n: '02',
    code: 'ATS',
    title: 'Auto Task Splitting',
    body: 'Long tasks get broken into focused sessions. Durations are calculated correctly and spread intelligently across the week.',
    tags: ['DURATION', 'FOCUS'],
  },
  {
    n: '03',
    code: 'LTS',
    title: 'Live Task Status',
    body: 'Three AI agents stream progress in real time. Watch your constraints parsed, tasks analysed, and schedule built — live.',
    tags: ['REALTIME', 'SYNC'],
  },
  {
    n: '04',
    code: 'SMO',
    title: 'Smart Onboarding',
    body: 'Set sleep, meals, and college blocks once. The calendar fills automatically. Fine-tune by dragging.',
    tags: ['SETUP'],
  },
  {
    n: '05',
    code: 'MAE',
    title: 'Multi-Agent Engine',
    body: 'Constraint parser → task analyser → scheduler. Three specialised agents, one coherent weekly plan.',
    tags: ['FLASK', '3-AGENT'],
  },
]

const HOW_STEPS = [
  {
    code: 'ONB',
    title: 'Onboarding',
    points: [
      'Set sleep, wake, and meal windows',
      'Paint fixed blocks — college, gym, commute',
      'Add tasks with estimated durations',
    ],
  },
  {
    code: 'EMP',
    title: 'Energy Mapping',
    points: [
      'Agent 1 parses your availability constraints',
      'Computes a personalised energy curve',
      'Identifies peak, plateau, and dip windows',
    ],
  },
  {
    code: 'AIS',
    title: 'AI Scheduling',
    points: [
      'Never schedules blocks in the past',
      'Correct split math across sessions',
      'Priority + energy alignment per task',
    ],
  },
  {
    code: 'ARS',
    title: 'Adapt & Reschedule',
    points: [
      'Drag blocks to fine-tune placement',
      'Re-run the AI with updated constraints',
      'Unschedulable tasks surfaced with reasons',
    ],
  },
]

/* ─── Framer helpers ─────────────────────────────── */

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
}

const stagger = (delay = 0) => ({
  hidden: {},
  show:   { transition: { staggerChildren: 0.1, delayChildren: delay } },
})

function Reveal({ children, delay = 0, className = '' }) {
  const ref  = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div
      ref={ref}
      className={className}
      initial="hidden"
      animate={inView ? 'show' : 'hidden'}
      variants={fadeUp}
      transition={{ delay }}
    >
      {children}
    </motion.div>
  )
}

/* ─── Energy-curve SVG illustration ─────────────── */

function EnergyCurve() {
  const [hovered, setHovered] = useState(null)

  const dots = [
    {
      cx: 60,  cy: 95,  label: 'Emails',
      why: 'Early morning — brain is warming up. Light inbox work eases you into the day before focus kicks in.',
    },
    {
      cx: 155, cy: 28,  label: 'Peak',
      why: 'Morning peak (9–11 AM). Cortisol is high, working memory is sharpest — the best window for deep, demanding work.',
    },
    {
      cx: 260, cy: 55,  label: 'Code review',
      why: 'Late morning — still alert but past the absolute peak. Great for analytical tasks that need care, not raw power.',
    },
    {
      cx: 355, cy: 88,  label: 'Lunch',
      why: 'Post-lunch dip (~1–2 PM). Blood flow shifts to digestion, alertness drops. Low-effort tasks or a short break fit here.',
    },
    {
      cx: 440, cy: 42,  label: 'Study',
      why: 'Afternoon recovery (3–4 PM). Energy rebounds after the dip — good for absorbing new material and lighter focused work.',
    },
    {
      cx: 550, cy: 72,  label: 'Admin',
      why: 'Early evening — energy is tapering. Admin, emails, and low-stakes decisions are a natural fit as the day winds down.',
    },
    {
      cx: 640, cy: 105, label: 'Wind down',
      why: 'Evening — melatonin starts rising. Your brain is shifting to rest mode; only light, relaxing tasks should remain.',
    },
  ]

  return (
    <div style={{ position: 'relative' }}>
      {/* Tooltip */}
      {hovered && (
        <div style={{
          position: 'absolute',
          left: `calc(${(hovered.cx / 700) * 100}% - 90px)`,
          top: `calc(${(hovered.cy / 140) * 100}% - 72px)`,
          width: '180px',
          background: '#111',
          border: '1px solid #2a2a2a',
          borderRadius: '6px',
          padding: '9px 11px',
          pointerEvents: 'none',
          zIndex: 10,
        }}>
          <div style={{ fontFamily: 'Space Mono, monospace', fontSize: '9px', letterSpacing: '0.08em', color: '#c8f135', marginBottom: '5px' }}>
            {hovered.label.toUpperCase()}
          </div>
          <div style={{ fontSize: '11px', color: '#aaa', lineHeight: 1.5 }}>
            {hovered.why}
          </div>
        </div>
      )}

      <svg
        viewBox="0 0 700 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-2xl mx-auto"
        style={{ overflow: 'visible' }}
      >
        {/* Gradient fill under curve */}
        <defs>
          <linearGradient id="curveGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#c8f135" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#c8f135" stopOpacity="0"    />
          </linearGradient>
        </defs>
        {/* Fill area */}
        <path
          d="M0,130 L0,95 C30,95 45,85 60,95 C90,108 110,28 155,28 C195,28 220,55 260,55 C295,55 330,88 355,88 C385,88 415,42 440,42 C480,42 510,72 550,72 C590,72 615,105 640,105 C665,105 680,115 700,115 L700,130 Z"
          fill="url(#curveGrad)"
        />
        {/* Main wave line */}
        <path
          className="wave-path"
          d="M0,95 C30,95 45,85 60,95 C90,108 110,28 155,28 C195,28 220,55 260,55 C295,55 330,88 355,88 C385,88 415,42 440,42 C480,42 510,72 550,72 C590,72 615,105 640,105 C665,105 680,115 700,115"
          stroke="#c8f135"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Dot markers with labels */}
        {dots.map(({ cx, cy, label, why }) => (
          <g
            key={label}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHovered({ cx, cy, label, why })}
            onMouseLeave={() => setHovered(null)}
          >
            {/* Invisible larger hit area */}
            <circle cx={cx} cy={cy} r="14" fill="transparent" />
            <circle
              cx={cx} cy={cy} r={hovered?.label === label ? 6 : 4.5}
              fill="#0a0a0a"
              stroke={hovered?.label === label ? '#c8f135' : '#c8f135'}
              strokeWidth={hovered?.label === label ? 2 : 1.5}
              style={{ transition: 'r 0.15s' }}
            />
            <circle cx={cx} cy={cy} r={hovered?.label === label ? 3 : 2} fill="#c8f135" style={{ transition: 'r 0.15s' }} />
            <text
              x={cx}
              y={cy - 12}
              textAnchor="middle"
              fill={hovered?.label === label ? '#c8f135' : '#888'}
              fontSize="7"
              fontFamily="Space Mono, monospace"
              letterSpacing="0.04em"
              style={{ transition: 'fill 0.15s' }}
            >
              {label.toUpperCase()}
            </text>
          </g>
        ))}
        {/* Dip label only */}
        <text x="355" y="104" textAnchor="middle" fill="#888" fontSize="6.5" fontFamily="Space Mono, monospace" opacity="0.7">DIP</text>
      </svg>
    </div>
  )
}

/* ─── Nav ────────────────────────────────────────── */

function Nav({ onCTA }) {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="fixed top-0 left-0 right-0 z-50 border-b"
      style={{ borderColor: 'var(--line)', background: 'rgba(10,10,10,0.85)', backdropFilter: 'blur(12px)' }}
    >
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <span style={{ color: 'var(--lime)', fontSize: '1.1rem', lineHeight: 1 }}>▲</span>
          <span style={{ fontFamily: 'Space Mono, monospace', fontSize: '.8rem', letterSpacing: '.06em', color: 'var(--text1)' }}>
            JUSTFINISHIT
          </span>
        </div>
        {/* Links + CTA */}
        <div className="flex items-center gap-8">
          <a href="#features" className="hidden md:block mono" style={{ color: 'var(--text2)' }}
            onMouseEnter={e => e.target.style.color='var(--text1)'}
            onMouseLeave={e => e.target.style.color='var(--text2)'}
          >
            Features
          </a>
          <a href="#how" className="hidden md:block mono" style={{ color: 'var(--text2)' }}
            onMouseEnter={e => e.target.style.color='var(--text1)'}
            onMouseLeave={e => e.target.style.color='var(--text2)'}
          >
            How It Works
          </a>
          <button
            onClick={onCTA}
            className="mono"
            style={{
              background: 'var(--lime)',
              color: '#0a0a0a',
              border: 'none',
              borderRadius: '2px',
              padding: '8px 16px',
              cursor: 'pointer',
              fontWeight: 700,
              transition: 'opacity .15s',
            }}
            onMouseEnter={e => e.currentTarget.style.opacity='.85'}
            onMouseLeave={e => e.currentTarget.style.opacity='1'}
          >
            BUILD SCHEDULE ▲
          </button>
        </div>
      </div>
    </motion.nav>
  )
}

/* ─── Main ───────────────────────────────────────── */

export default function App() {
  const goToApp = () => { window.location.href = '/' }

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', position: 'relative', zIndex: 1 }}>
      <Nav onCTA={goToApp} />

      {/* ── Hero ─────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 pt-40 pb-28">
        <motion.div
          initial="hidden"
          animate="show"
          variants={stagger(0.1)}
        >
          {/* Greeting pill */}
          <motion.div variants={fadeUp} className="mb-8">
            <span className="pill">▲ HEY THERE</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            variants={fadeUp}
            style={{
              fontFamily: 'Inter, sans-serif',
              fontSize: 'clamp(2.4rem, 5vw, 4.2rem)',
              fontWeight: 300,
              lineHeight: 1.1,
              letterSpacing: '-.02em',
              color: 'var(--text1)',
              maxWidth: '780px',
              marginBottom: '28px',
            }}
          >
            JustFinishIt builds your day around your{' '}
            <span style={{ color: 'var(--lime)', fontWeight: 500 }}>natural energy</span>{' '}
            — hard tasks when you're sharp, busywork in the dips.
          </motion.h1>

          {/* Sub-copy */}
          <motion.p
            variants={fadeUp}
            style={{ color: 'var(--text2)', fontSize: '1rem', maxWidth: '520px', lineHeight: 1.7, marginBottom: '40px' }}
          >
            Three AI agents map your availability, split your tasks intelligently, and drop them exactly where your
            brain is ready for them.
          </motion.p>

          {/* CTAs */}
          <motion.div variants={fadeUp} className="flex items-center gap-4 flex-wrap mb-20">
            <button
              onClick={goToApp}
              style={{
                background: 'var(--lime)',
                color: '#0a0a0a',
                border: 'none',
                borderRadius: '2px',
                padding: '13px 28px',
                fontFamily: 'Space Mono, monospace',
                fontSize: '.72rem',
                fontWeight: 700,
                letterSpacing: '.08em',
                cursor: 'pointer',
                transition: 'opacity .15s',
              }}
              onMouseEnter={e => e.currentTarget.style.opacity='.85'}
              onMouseLeave={e => e.currentTarget.style.opacity='1'}
            >
              BUILD MY SCHEDULE ▲
            </button>
            <a
              href="#how"
              style={{
                color: 'var(--text2)',
                fontFamily: 'Space Mono, monospace',
                fontSize: '.68rem',
                letterSpacing: '.06em',
                textDecoration: 'none',
                transition: 'color .15s',
              }}
              onMouseEnter={e => e.target.style.color='var(--text1)'}
              onMouseLeave={e => e.target.style.color='var(--text2)'}
            >
              HOW IT WORKS ↓
            </a>
          </motion.div>

          {/* Energy curve illustration */}
          <motion.div variants={fadeUp}>
            <div
              style={{
                border: '1px solid var(--line)',
                borderRadius: '4px',
                padding: '36px 24px 28px',
                background: 'var(--surface)',
                position: 'relative',
              }}
            >
              {/* Corner label */}
              <span className="mono absolute top-4 left-5" style={{ color: 'var(--text3)' }}>
                ENERGY / 24H
              </span>
              <span className="mono absolute top-4 right-5" style={{ color: 'var(--text3)' }}>
                ▲ ADAPTIVE
              </span>
              <EnergyCurve />
              {/* Bottom legend */}
              <div className="flex justify-between mt-5 px-2">
                {['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'].map(t => (
                  <span key={t} className="mono" style={{ color: 'var(--text3)' }}>{t}</span>
                ))}
              </div>
            </div>
          </motion.div>

        </motion.div>
      </section>

      {/* ── Divider ─────────────────────────────── */}
      <div className="divider" />

      {/* ── Features ────────────────────────────── */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-24">
        <Reveal className="mb-12">
          <div className="flex items-end justify-between flex-wrap gap-4">
            <div>
              <span className="mono mb-3 block" style={{ color: 'var(--text3)' }}>▲ FEATURES</span>
              <h2 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.4rem)', fontWeight: 300, letterSpacing: '-.02em' }}>
                Everything you need.
              </h2>
            </div>
            <span className="mono" style={{ color: 'var(--text3)' }}>5 MODULES</span>
          </div>
        </Reveal>

        {/* Horizontal scroll cards */}
        <div className="feat-scroll pb-2">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.code}
              className="feat-card"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Top row */}
              <div className="flex items-start justify-between mb-5">
                <span className="mono" style={{ color: 'var(--text3)' }}>{f.n}</span>
                <span
                  className="mono"
                  style={{
                    color: 'var(--lime)',
                    border: '1px solid rgba(200,241,53,.25)',
                    borderRadius: '2px',
                    padding: '2px 8px',
                  }}
                >
                  {f.code}
                </span>
              </div>
              {/* Title */}
              <h3 style={{ fontSize: '1.05rem', fontWeight: 500, marginBottom: '12px', lineHeight: 1.3 }}>{f.title}</h3>
              {/* Body */}
              <p style={{ fontSize: '.82rem', color: 'var(--text2)', lineHeight: 1.65, marginBottom: '20px' }}>{f.body}</p>
              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                {f.tags.map(tag => (
                  <span key={tag} className="mono" style={{ color: 'var(--text3)', border: '1px solid var(--line)', borderRadius: '2px', padding: '2px 7px' }}>
                    ▲ {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Drag hint */}
        <Reveal delay={0.1}>
          <p className="mono mt-5" style={{ color: 'var(--text3)' }}>← DRAG TO EXPLORE →</p>
        </Reveal>
      </section>

      {/* ── Divider ─────────────────────────────── */}
      <div className="divider" />

      {/* ── How It Works ────────────────────────── */}
      <section id="how" className="max-w-6xl mx-auto px-6 py-24">
        <Reveal className="mb-12">
          <span className="mono mb-3 block" style={{ color: 'var(--text3)' }}>▲ HOW IT WORKS</span>
          <h2 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.4rem)', fontWeight: 300, letterSpacing: '-.02em' }}>
            Four steps to a smarter week.
          </h2>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {HOW_STEPS.map((step, i) => (
            <motion.div
              key={step.code}
              className="how-card"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Step number */}
              <span className="mono mb-4 block" style={{ color: 'var(--text3)' }}>0{i + 1}</span>
              {/* Code badge */}
              <span
                className="mono mb-5 inline-block"
                style={{
                  color: 'var(--lime)',
                  border: '1px solid rgba(200,241,53,.25)',
                  borderRadius: '2px',
                  padding: '2px 8px',
                }}
              >
                {step.code}
              </span>
              {/* Title */}
              <h3 style={{ fontSize: '1rem', fontWeight: 500, marginBottom: '16px' }}>{step.title}</h3>
              {/* Points */}
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {step.points.map(pt => (
                  <li key={pt} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <span style={{ color: 'var(--lime)', fontSize: '.65rem', marginTop: '3px', flexShrink: 0 }}>▲</span>
                    <span style={{ fontSize: '.8rem', color: 'var(--text2)', lineHeight: 1.55 }}>{pt}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Divider ─────────────────────────────── */}
      <div className="divider" />

      {/* ── CTA strip ───────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <Reveal>
          <div
            style={{
              border: '1px solid var(--line)',
              borderRadius: '4px',
              padding: '56px 48px',
              background: 'var(--surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '32px',
            }}
          >
            <div>
              <span className="mono mb-3 block" style={{ color: 'var(--text3)' }}>▲ GET STARTED</span>
              <h2 style={{ fontSize: 'clamp(1.4rem, 2.5vw, 2rem)', fontWeight: 300, letterSpacing: '-.02em', maxWidth: '480px' }}>
                Stop planning. Start finishing.
              </h2>
            </div>
            <button
              onClick={goToApp}
              style={{
                background: 'var(--lime)',
                color: '#0a0a0a',
                border: 'none',
                borderRadius: '2px',
                padding: '14px 32px',
                fontFamily: 'Space Mono, monospace',
                fontSize: '.72rem',
                fontWeight: 700,
                letterSpacing: '.08em',
                cursor: 'pointer',
                transition: 'opacity .15s',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={e => e.currentTarget.style.opacity='.85'}
              onMouseLeave={e => e.currentTarget.style.opacity='1'}
            >
              BUILD MY SCHEDULE ▲
            </button>
          </div>
        </Reveal>
      </section>

      {/* ── Footer ──────────────────────────────── */}
      <div className="divider" />
      <footer className="max-w-6xl mx-auto px-6 py-8 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <span style={{ color: 'var(--lime)', fontSize: '.9rem' }}>▲</span>
          <span className="mono" style={{ color: 'var(--text3)' }}>JUSTFINISHIT</span>
        </div>
        <span className="mono" style={{ color: 'var(--text3)' }}>BUILT WITH 3-AGENT AI</span>
      </footer>
    </div>
  )
}
