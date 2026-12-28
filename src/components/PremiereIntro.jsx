import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { premiereSeenKey } from '../lib/intro'
import Logo from './Logo'
import { lockScroll } from './SmoothScroll'
import { EASE_EXPO, EASE_OUT_EXPO } from './ui'

// The opening of a Premiere, shown once per visitor. One heartbeat splits into
// two, each lights a twin, and the two halves of the title meet in the middle.
// Then the whole screen closes down onto the player, where the welcome waits.
const HOLD = 6300 // the sequence, before it closes onto the player
const CLOSE = 1.3 // seconds
const ART_CAP = 2500 // longest wait for the artwork, in ms

const BLUE = '#6fb1ff'
const AMBER = '#ffa53d'
const PULSE =
  'M0 100H360l12-9 12 9h22l9 13 15-88 17 134 13-59h24l15-13 16 13H640l9 13 15-88 17 134 13-59h24l15-13 16 13H1000'

/** One twin stepping out of the dark: a lamp that flickers, catches, then holds. */
function Lamp({ at, delay, children }) {
  const mask = `radial-gradient(ellipse 42% 75% at ${at} 58%, #000 25%, transparent 100%)`
  return (
    <motion.div
      className="absolute inset-0"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 0.55, 0.08, 0.7, 0.3, 1] }}
      transition={{ duration: 1.1, delay, times: [0, 0.08, 0.2, 0.32, 0.45, 1], ease: 'linear' }}
    >
      {children}
    </motion.div>
  )
}

function Art({ intro }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcSet={intro.tall} />
      <img src={intro.wide} alt="" draggable={false} className="h-full w-full object-cover" />
    </picture>
  )
}

/** Half of the title, drifting in from its own side in its own colour. */
function Ghost({ from, colour, children }) {
  return (
    <motion.span
      aria-hidden="true"
      className="absolute inset-0 mix-blend-screen"
      style={{ color: colour }}
      initial={{ x: from, opacity: 0 }}
      animate={{ x: '0%', opacity: [0, 0.9, 0.9, 0] }}
      transition={{
        x: { duration: 1.5, delay: 3.3, ease: EASE_OUT_EXPO },
        opacity: { duration: 1.9, delay: 3.3, times: [0, 0.2, 0.7, 1], ease: 'linear' },
      }}
    >
      {children}
    </motion.span>
  )
}

function Sequence({ premiere }) {
  const { intro, title } = premiere
  return (
    <div aria-hidden="true" className="absolute inset-0">
      {/* One slow camera move over the whole scene */}
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.16 }}
        animate={{ scale: 1 }}
        transition={{ duration: 8, ease: [0.2, 0.6, 0.2, 1] }}
      >
        <Lamp at="30%" delay={1.7}>
          <Art intro={intro} />
        </Lamp>
        <Lamp at="70%" delay={2.4}>
          <Art intro={intro} />
        </Lamp>
      </motion.div>

      {/* Smoke crossing in front of them */}
      <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 2.5, delay: 1.8 }}>
        <div className="smoke-depth smoke-near" />
      </motion.div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgb(5_5_6/0.85)_100%)]" />

      {/* The heartbeat: gold, then two minds */}
      <svg viewBox="0 0 1000 200" className="absolute left-1/2 top-1/2 w-[max(100%,44rem)] -translate-x-1/2 -translate-y-1/2 overflow-visible">
        {[
          { colour: BLUE, y: -46 },
          { colour: AMBER, y: 46 },
        ].map(({ colour, y }) => (
          <motion.path
            key={colour}
            d={PULSE}
            fill="none"
            stroke={colour}
            strokeWidth="1.6"
            style={{ filter: `drop-shadow(0 0 7px ${colour})` }}
            initial={{ y: 0, opacity: 0 }}
            animate={{ y, opacity: [0, 1, 0] }}
            transition={{ duration: 1.5, delay: 1.5, ease: EASE_OUT_EXPO, opacity: { duration: 1.5, delay: 1.5, times: [0, 0.12, 1] } }}
          />
        ))}
        <motion.path
          d={PULSE}
          fill="none"
          stroke="var(--color-amber)"
          strokeWidth="1.8"
          style={{ filter: 'drop-shadow(0 0 9px rgb(245 200 120 / 0.9))' }}
          initial={{ pathLength: 0, opacity: 1 }}
          animate={{ pathLength: 1, opacity: 0 }}
          transition={{ pathLength: { duration: 1.3, delay: 0.25, ease: [0.6, 0, 0.3, 1] }, opacity: { duration: 0.3, delay: 1.5 } }}
        />
      </svg>

      {/* Lens flare as the two halves of the title meet */}
      <motion.div
        className="absolute inset-x-0 top-1/2 h-px"
        style={{
          background: 'linear-gradient(90deg, transparent, #6fb1ff 30%, #fff4dc 50%, #ffa53d 70%, transparent)',
          boxShadow: '0 0 50px 6px rgb(245 200 120 / 0.45)',
        }}
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: [0, 1, 1.2], opacity: [0, 1, 0] }}
        transition={{ duration: 1.5, delay: 3.95, times: [0, 0.35, 1], ease: 'easeOut' }}
      />

      <div className="absolute inset-0 grid place-items-center px-6 text-center">
        <div className="relative">
          <p className="title-serif relative pb-[0.12em] text-[clamp(3.6rem,13vw,12.5rem)] italic">
            <Ghost from="-38%" colour={BLUE}>{title}</Ghost>
            <Ghost from="38%" colour={AMBER}>{title}</Ghost>
            <motion.span
              className="block"
              style={{ textShadow: '0 0 90px rgb(226 168 75 / 0.55), 0 4px 40px rgb(0 0 0 / 0.7)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 4.1 }}
            >
              {title}
            </motion.span>
          </p>
          <motion.div
            className="absolute inset-x-0 top-full mt-5 flex justify-center sm:mt-8"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 4.6, ease: EASE_OUT_EXPO }}
          >
            <Logo className="h-9 w-auto text-gold sm:h-12" />
          </motion.div>
        </div>
      </div>

      {/* Widescreen bars */}
      <div className="absolute inset-x-0 top-0 h-[11%] bg-black" />
      <div className="absolute inset-x-0 bottom-0 h-[11%] bg-black" />
      <div className="cine-grain absolute inset-0" />
    </div>
  )
}

/** `target` is the player frame the screen closes onto. */
export default function PremiereIntro({ premiere, target, onDone }) {
  const { slug, intro } = premiere
  const skip = useRef(null)
  const [ready, setReady] = useState(false)
  const [closing, setClosing] = useState(null)

  const close = useCallback(() => {
    try {
      localStorage.setItem(premiereSeenKey(slug), '1')
    } catch {
      /* private mode: it simply plays again next time */
    }
    const r = target.current?.querySelector('.premiere-frame')?.getBoundingClientRect()
    setClosing(
      (current) =>
        current ??
        (r
          ? `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 16px)`
          : 'inset(50% 50% 50% 50% round 16px)'),
    )
  }, [slug, target])

  useEffect(() => {
    lockScroll(true)
    skip.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => {
      lockScroll(false)
      window.removeEventListener('keydown', onKey)
    }
  }, [close])

  // Nothing starts until the artwork can be drawn without a hitch.
  useEffect(() => {
    let live = true
    const start = () => live && setReady(true)
    const img = new Image()
    img.src = window.matchMedia('(max-aspect-ratio: 4/5)').matches ? intro.tall : intro.wide
    img.decode().then(start, start)
    const cap = setTimeout(start, ART_CAP)
    return () => {
      live = false
      clearTimeout(cap)
    }
  }, [intro])

  useEffect(() => {
    if (!ready || closing) return
    const id = setTimeout(close, HOLD)
    return () => clearTimeout(id)
  }, [ready, closing, close])

  // On the body, so it covers the page from its first frame instead of fading in with it.
  return createPortal(
    <motion.div
      className="premiere-lock fixed inset-0 z-[130] overflow-hidden bg-black"
      initial={{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }}
      animate={closing ? { clipPath: closing, opacity: 0 } : undefined}
      transition={{ clipPath: { duration: CLOSE, ease: EASE_EXPO }, opacity: { duration: 0.7, delay: CLOSE - 0.1, ease: 'linear' } }}
      onAnimationComplete={() => closing && onDone()}
    >
      {ready && <Sequence premiere={premiere} />}
      <button
        ref={skip}
        type="button"
        onClick={close}
        className={`hud-label absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 min-h-11 cursor-pointer px-4 transition-opacity duration-300 hover:!text-gold sm:right-8 ${closing ? 'opacity-0' : ''}`}
      >
        Skip
      </button>
    </motion.div>,
    document.body,
  )
}
