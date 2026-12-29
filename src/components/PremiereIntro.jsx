import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { premiereSeenKey } from '../lib/intro'
import Logo from './Logo'
import { lockScroll } from './SmoothScroll'
import { EASE_EXPO } from './ui'

// The opening of a Premiere, shown once per visitor. One heartbeat splits into
// two, each lights a twin, and the two halves of the title meet in the middle.
// Then the whole screen closes down onto the player, where the welcome waits.
const HOLD = 6300 // the sequence, before it closes onto the player
const CLOSE = 1.3 // seconds
const REST = 1200 // the page behind starts moving again this long before the close
const ART_CAP = 2500 // longest wait for the artwork, in ms

const BLUE = '#6fb1ff'
const AMBER = '#ffa53d'
const PULSE =
  'M0 100H360l12-9 12 9h22l9 13 15-88 17 134 13-59h24l15-13 16 13H640l9 13 15-88 17 134 13-59h24l15-13 16 13H1000'

/** One heartbeat line. Drawn once, then only ever moved or faded. */
function Pulse({ colour, className, width = 1.6 }) {
  return (
    <div className={`opening-line ${className}`}>
      <svg viewBox="0 0 1000 200" fill="none" stroke={colour} className="w-full overflow-visible">
        <path d={PULSE} strokeWidth="13" opacity="0.07" />
        <path d={PULSE} strokeWidth="7" opacity="0.14" />
        <path d={PULSE} strokeWidth={width} />
      </svg>
    </div>
  )
}

/**
 * Every moving part here animates opacity or transform in CSS (see "opening" in
 * index.css), so the graphics chip plays it alone and a busy page cannot make it
 * stutter. Keep it that way: no filters, blends or masks on anything that moves.
 */
function Sequence({ premiere }) {
  const { intro, title } = premiere
  return (
    <div aria-hidden="true" className="absolute inset-0">
      {/* One slow camera move over the twins. Each stands behind a dark that lifts like a lamp catching */}
      <div className="opening-camera absolute inset-0">
        <picture>
          <source media="(max-aspect-ratio: 4/5)" srcSet={intro.tall} />
          <img src={intro.wide} alt="" decoding="sync" draggable={false} className="opening-art h-full w-full object-cover" />
        </picture>
        <div className="opening-dark is-left" />
        <div className="opening-dark is-right" />
      </div>

      {/* Smoke crossing in front of them */}
      <div className="opening-smoke absolute inset-0">
        <div className="smoke-depth smoke-near" />
      </div>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgb(5_5_6/0.85)_100%)]" />

      {/* The heartbeat: gold, then two minds */}
      <div className="opening-pulse">
        <Pulse colour={BLUE} className="is-blue" />
        <Pulse colour={AMBER} className="is-amber" />
        <div className="opening-wipe">
          <div className="opening-unwipe">
            <Pulse colour="var(--color-amber)" className="is-gold" width={1.8} />
          </div>
        </div>
      </div>

      {/* Lens flare as the two halves of the title meet */}
      <div className="opening-flare" />

      <div className="absolute inset-0 grid place-items-center px-6 text-center">
        <div className="relative">
          <p className="title-serif relative pb-[0.12em] text-[clamp(3.6rem,13vw,12.5rem)] italic">
            <span className="opening-ghost is-left" style={{ color: BLUE }}>{title}</span>
            <span className="opening-ghost is-right" style={{ color: AMBER }}>{title}</span>
            <span className="opening-title">{title}</span>
          </p>
          <div className="opening-logo">
            <Logo className="h-9 w-auto text-gold sm:h-12" />
          </div>
        </div>
      </div>

      {/* Widescreen bars */}
      <div className="absolute inset-x-0 top-0 h-[11%] bg-black" />
      <div className="absolute inset-x-0 bottom-0 h-[11%] bg-black" />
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
    delete document.documentElement.dataset.opening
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

  // Everything behind the opening holds still while it plays.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.opening = ''
    return () => delete root.dataset.opening
  }, [])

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

  // Nothing starts until the artwork and lettering can be drawn without a hitch.
  useEffect(() => {
    let live = true
    const start = () => live && setReady(true)
    const img = new Image()
    img.src = window.matchMedia('(max-aspect-ratio: 4/5)').matches ? intro.tall : intro.wide
    Promise.allSettled([img.decode(), document.fonts?.load(`italic 100px ${getComputedStyle(document.documentElement).getPropertyValue('--font-serif')}`, premiere.title)]).then(() =>
      requestAnimationFrame(() => requestAnimationFrame(start)),
    )
    const cap = setTimeout(start, ART_CAP)
    return () => {
      live = false
      clearTimeout(cap)
    }
  }, [intro, premiere.title])

  useEffect(() => {
    if (!ready || closing) return
    const wake = setTimeout(() => delete document.documentElement.dataset.opening, HOLD - REST)
    const id = setTimeout(close, HOLD)
    return () => {
      clearTimeout(wake)
      clearTimeout(id)
    }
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
