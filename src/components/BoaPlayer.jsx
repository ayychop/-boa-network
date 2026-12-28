import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Logo from './Logo'
import { lockScroll } from './SmoothScroll'
import { EASE_OUT_EXPO, HudCorners, MagneticButton } from './ui'
import { getCardLink } from '../data/premieres'
import { useCaptionPrefs, useCaptions } from '../lib/captions'
import { clearResume, readResume, saveResume } from '../lib/resume'
import { useFilmSize } from '../lib/useFilmSize'
import { useYouTubePlayer } from '../lib/useYouTubePlayer'
import { CaptionLayer, CaptionMenu } from './PremiereCaptions'

const IDLE_MS = 2600
// YouTube flashes its own white pause icon for about 4.5s after play, resume or
// seek, and has no setting to stop it. Our gold pause disc sits over it until it goes.
const MASK_MS = 5000
// Double tap the left or right of the picture to skip. Each extra tap skips again.
const SKIP_SECONDS = 6
const DOUBLE_TAP_MS = 280
const KEEP_SKIPPING_MS = 700
const SIDE = 0.4
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]
// Press and hold the picture to run at double speed until you let go.
const HOLD_MS = 450
const HOLD_RATE = 2
const RESUME_NOTE_MS = 7000
// Only one film plays at a time, however many are on the page.
const PLAY_EVENT = 'boa-play'

const clock = (seconds) => {
  const s = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(s / 60) % 60
  const hours = Math.floor(s / 3600)
  const tail = String(s % 60).padStart(2, '0')
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${tail}` : `${minutes}:${tail}`
}

const Icon = ({ size = 20, children }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
const PLAY = <path fill="currentColor" stroke="none" d="M7 4.5v15a.6.6 0 0 0 .9.5l12-7.5a.6.6 0 0 0 0-1l-12-7.5a.6.6 0 0 0-.9.5z" />
const PAUSE = <path fill="currentColor" stroke="none" d="M7 4.5h3.2v15H7zM13.8 4.5H17v15h-3.2z" />
const SPEAKER = <path fill="currentColor" d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z" />
const SOUND = <>{SPEAKER}<path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4" /></>
const MUTED = <>{SPEAKER}<path d="m16 9.5 5 5m0-5-5 5" /></>
const CAPTIONS = <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10.5 10.4a2 2 0 1 0 0 3.2M17 10.4a2 2 0 1 0 0 3.2" /></>
const EXPAND = <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
const SHRINK = <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
const BACK = <path d="m11.5 7-5 5 5 5M18 7l-5 5 5 5" />
const FORWARD = <path d="m12.5 7 5 5-5 5M6 7l5 5-5 5" />
const ENLARGE = <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M10 12H6.5m1.7-2-2 2 2 2M14 12h3.5m-1.7-2 2 2-2 2" /></>
const REDUCE = <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M6 12h3.5m-1.7-2 2 2-2 2M18 12h-3.5m1.7-2-2 2 2 2" /></>

function ControlButton({ label, onClick, children, className = '', ...rest }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className={`premiere-control ${className}`} {...rest}>
      <Icon>{children}</Icon>
    </button>
  )
}

/** The welcome over the locked player. Fades away on Enter Premiere. */
function Veil({ title, art, onEnter }) {
  return (
    <motion.div
      className="absolute inset-0 z-40 grid place-items-center overflow-hidden px-5 py-8 text-center"
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 1.1, ease: EASE_OUT_EXPO }}
    >
      <img src={art} alt="" draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover blur-md" />
      <div className="absolute inset-0 bg-obsidian/70" />
      <div aria-hidden="true" className="cine-pool absolute inset-0" />
      <div aria-hidden="true" className="cine-sweep" />
      <div aria-hidden="true" className="cine-grain absolute inset-0" />
      <div className="relative flex flex-col items-center">
        <Logo className="h-9 w-auto text-gold sm:h-12" />
        <p className="gold-shimmer hud-label mt-7 !text-[0.75rem] sm:mt-9 sm:!text-[0.875rem]">VIP ACCESS UNLOCKED</p>
        <h2 className="title-serif mt-4 max-w-[17ch] text-[clamp(2.1rem,4.6vw,4.25rem)] italic !leading-[1] sm:mt-5">
          Welcome to the exclusive Premiere of {title}
        </h2>
        <p className="mt-4 text-sm text-bone/75 sm:mt-6 sm:text-base">You are watching before general release</p>
        <MagneticButton type="button" onClick={onEnter} className="mt-7 sm:mt-9">
          Enter Premiere
        </MagneticButton>
      </div>
    </motion.div>
  )
}

/** Speed: six steps, one tap. */
function SpeedMenu({ rate, onPick }) {
  return (
    <div role="group" aria-label="Speed" className="premiere-menu boa-speeds">
      {SPEEDS.map((speed) => (
        <button key={speed} type="button" aria-pressed={rate === speed} onClick={() => onPick(speed)} className="boa-speed">
          {speed}x
        </button>
      ))}
    </div>
  )
}

/** The progress line, with the time under the finger or cursor. */
function Scrubber({ time, duration, onSeek }) {
  const [peek, setPeek] = useState(null)
  const max = Math.max(1, Math.floor(duration))
  const look = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const at = Math.min(1, Math.max(0, (e.clientX - box.left - 6) / (box.width - 12)))
    setPeek({ x: 6 + at * (box.width - 12), time: at * max })
  }
  const away = () => setPeek(null)
  return (
    <div
      className="boa-scrub"
      onPointerDown={look}
      onPointerMove={look}
      onPointerLeave={away}
      onPointerCancel={away}
      onPointerUp={(e) => e.pointerType === 'touch' && away()}
    >
      {peek && (
        <span aria-hidden="true" className="boa-peek" style={{ left: peek.x }}>
          {clock(peek.time)}
        </span>
      )}
      <input
        type="range"
        aria-label="Progress"
        aria-valuetext={`${Math.floor(time / 60)} minutes ${Math.floor(time % 60)} seconds`}
        min={0}
        max={max}
        step={1}
        value={Math.floor(time)}
        onChange={(e) => onSeek(Number(e.target.value))}
        className="premiere-progress"
        style={{ '--played': `${duration ? (time / duration) * 100 : 0}%` }}
      />
    </div>
  )
}

/**
 * The BOA player, used for every film on the site. The embed is never touched
 * directly: a shield sits over the video at all times and every control is ours.
 * These are deterrents, not protection: the video ID can still be found by
 * anyone who opens developer tools.
 *
 * video: { title, videoId, cover, intro?, captions?, picture? }
 *   cover    shown once the film has started; `intro.wide` is the textless art before it
 *   picture  shape of the film inside the 16:9 video, if it carries black bars
 * welcome: opens with the VIP welcome (Premieres)
 * next: { slug, label } offered when the film ends
 */
export default function BoaPlayer({ video, playLabel = 'Play', welcome = false, autoStart = false, next }) {
  const { title, videoId, cover, intro, captions: captionsSrc, picture } = video
  const nextLink = next && getCardLink(next.slug)
  const frame = useRef(null)
  const mount = useRef(null)
  const bigPlay = useRef(null)
  const idleTimer = useRef(0)
  const maskTimer = useRef(0)
  const pointer = useRef('mouse')
  const tap = useRef({ timer: 0, side: 0, at: 0, skippedAt: 0 })
  const target = useRef({ time: 0, at: 0 })
  const [skipped, setSkipped] = useState(null)
  const [masked, setMasked] = useState(true)
  const [entered, setEntered] = useState(!welcome)
  // Nothing loads from the video host until the player is close to the screen.
  const [near, setNear] = useState(welcome || autoStart)
  const [controls, setControls] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  // iPhones cannot make a page element fullscreen, so the frame fills the window instead.
  const [filled, setFilled] = useState(false)
  const [menu, setMenu] = useState(null) // null | 'captions' | 'speed'
  const [resumeAt] = useState(() => readResume(videoId))
  const [resumeNote, setResumeNote] = useState(false)
  const [holding, setHolding] = useState(false)
  const hold = useRef({ timer: 0, active: false, endedAt: 0, x: 0, y: 0 })
  const [prefs, updatePrefs] = useCaptionPrefs()
  const captions = useCaptions(captionsSrc, entered)
  const { getTime, status, started, muted, silenced, time, duration, rate, play, pause, toggleMute, seek, setRate } = useYouTubePlayer({
    mount,
    videoId,
    title,
    enabled: entered && near,
    startAt: resumeAt,
  })

  const running = status === 'playing' || status === 'buffering'
  const waiting = status === 'loading' || status === 'buffering'
  const big = fullscreen || filled
  const { scale, enlarged, resizable, toggleSize, nudgeSize, justPinched } = useFilmSize(frame, big, picture)
  // At the end of a film the picture is given over to what comes next.
  const showControls = (started && (controls || menu || !running)) && (big || status !== 'ended')

  const wake = useCallback(() => {
    setControls(true)
    clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => setControls(false), IDLE_MS)
  }, [])
  useEffect(() => {
    if (running) wake()
    return () => clearTimeout(idleTimer.current)
  }, [running, wake])

  const mask = useCallback(() => {
    setMasked(true)
    clearTimeout(maskTimer.current)
    maskTimer.current = setTimeout(() => setMasked(false), MASK_MS)
  }, [])
  useEffect(() => {
    if (status === 'playing') mask()
    else setMasked(true)
    return () => clearTimeout(maskTimer.current)
  }, [status, mask])

  useEffect(() => {
    if (welcome && entered) bigPlay.current?.focus({ preventScroll: true })
  }, [welcome, entered])

  useEffect(() => {
    if (near) return
    const watch = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '500px' })
    watch.observe(frame.current)
    return () => watch.disconnect()
  }, [near])

  useEffect(() => {
    if (autoStart) play()
  }, [autoStart, play])

  // Starting one film pauses any other.
  useEffect(() => {
    if (status === 'playing') window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: videoId }))
  }, [status, videoId])
  useEffect(() => {
    const onOther = (e) => e.detail !== videoId && pause()
    window.addEventListener(PLAY_EVENT, onOther)
    return () => window.removeEventListener(PLAY_EVENT, onOther)
  }, [videoId, pause])

  // Lights down: the site's smoke and vignette clear off the picture while it runs.
  useEffect(() => {
    if (!running) return
    const root = document.documentElement
    root.dataset.films = Number(root.dataset.films || 0) + 1
    return () => {
      const left = Number(root.dataset.films) - 1
      if (left > 0) root.dataset.films = left
      else delete root.dataset.films
    }
  }, [running])

  // Remember the place, and say so when a film picks up from it.
  const beat = Math.floor(time / 5)
  useEffect(() => {
    if (status === 'ended') clearResume(videoId)
    else if (started && beat > 0) saveResume(videoId, beat * 5, duration)
  }, [beat, status, started, duration, videoId])
  useEffect(() => {
    if (!started || !resumeAt) return
    setResumeNote(true)
    const id = setTimeout(() => setResumeNote(false), RESUME_NOTE_MS)
    return () => clearTimeout(id)
  }, [started, resumeAt])

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === frame.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // The top layer: above the whole page, whatever the frame happens to sit inside.
  useLayoutEffect(() => {
    const el = frame.current
    if (!filled || !el.showPopover) return
    el.setAttribute('popover', 'manual')
    el.showPopover()
    return () => {
      if (el.isConnected) el.hidePopover()
      el.removeAttribute('popover')
    }
  }, [filled])

  useEffect(() => {
    if (!filled) return
    lockScroll(true)
    document.documentElement.classList.add('premiere-filled')
    const onKey = (e) => e.key === 'Escape' && setFilled(false)
    window.addEventListener('keydown', onKey)
    return () => {
      lockScroll(false)
      document.documentElement.classList.remove('premiere-filled')
      window.removeEventListener('keydown', onKey)
    }
  }, [filled])

  const toggle = () => (running ? pause() : play())

  const skip = (side) => {
    // YouTube takes a moment to report a seek, so quick skips add up from the last one.
    const from = Date.now() - target.current.at < 1000 ? target.current.time : getTime()
    const to = Math.min(Math.max(0, duration - 1.5), Math.max(0, from + side * SKIP_SECONDS))
    target.current = { time: to, at: Date.now() }
    seek(to)
    if (running) mask()
    setSkipped((was) => ({ side, seconds: (was?.side === side ? was.seconds : 0) + SKIP_SECONDS, id: Date.now() }))
  }
  useEffect(() => {
    if (!skipped) return
    const id = setTimeout(() => setSkipped(null), 800)
    return () => clearTimeout(id)
  }, [skipped])
  useEffect(() => {
    const pending = tap.current
    return () => clearTimeout(pending.timer)
  }, [])

  const toggleFullscreen = async () => {
    if (document.fullscreenElement) return document.exitFullscreen()
    if (filled) return setFilled(false)
    try {
      await frame.current.requestFullscreen()
    } catch {
      return setFilled(true)
    }
    // Phones turn to landscape where the browser allows it.
    screen.orientation?.lock?.('landscape').catch(() => {})
  }

  const startHold = (e) => {
    const h = hold.current
    clearTimeout(h.timer)
    if (!e.isPrimary) return endHold()
    if (!running || menu || e.button !== 0 || rate >= HOLD_RATE) return
    h.x = e.clientX
    h.y = e.clientY
    h.timer = setTimeout(() => {
      h.active = true
      h.rate = rate
      setRate(HOLD_RATE)
      setHolding(true)
    }, HOLD_MS)
  }
  const moveHold = (e) => {
    const h = hold.current
    if (!h.active && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 12) clearTimeout(h.timer)
  }
  const endHold = () => {
    const h = hold.current
    clearTimeout(h.timer)
    if (!h.active) return
    h.active = false
    h.endedAt = Date.now()
    setRate(h.rate)
    setHolding(false)
  }
  useEffect(() => {
    const h = hold.current
    return () => clearTimeout(h.timer)
  }, [])

  const stepSpeed = (by) => {
    const at = SPEEDS.indexOf(rate) + by
    if (SPEEDS[at]) setRate(SPEEDS[at])
  }

  const onShield = (e) => {
    // Letting go after a pinch or a hold is not a tap.
    if (justPinched() || Date.now() - hold.current.endedAt < 400) return
    if (menu) return setMenu(null)
    // On touch, the first tap brings the controls back and the next one pauses.
    const single = () => (running && !controls && pointer.current === 'touch' ? wake() : toggle())
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    const side = !started || !duration ? 0 : x < SIDE ? -1 : x > 1 - SIDE ? 1 : 0
    const last = tap.current
    const now = Date.now()
    const again = side && side === last.side && (now - last.at < DOUBLE_TAP_MS || now - last.skippedAt < KEEP_SKIPPING_MS)
    clearTimeout(last.timer)
    last.side = side
    last.at = now
    if (again) {
      last.skippedAt = now
      return skip(side)
    }
    last.skippedAt = 0
    if (!side) return single()
    // At the sides, wait a moment in case a second tap is coming.
    last.timer = setTimeout(single, DOUBLE_TAP_MS)
  }

  const onKeyDown = (e) => {
    if (!entered || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'm') toggleMute()
    else if (e.key === 'c' && captionsSrc) updatePrefs({ on: !prefs.on })
    else if (e.key === 'Escape' && menu) setMenu(null)
    else if (e.key === 'f') toggleFullscreen()
    else if (started && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.type !== 'range') skip(e.key === 'ArrowLeft' ? -1 : 1)
    else if (big && (e.key === '+' || e.key === '=')) nudgeSize(0.25)
    else if (big && e.key === '-') nudgeSize(-0.25)
    else if (started && (e.key === '>' || e.key === '<')) stepSpeed(e.key === '>' ? 1 : -1)
    else if (e.key === 'k' || (e.key === ' ' && e.target === frame.current)) {
      e.preventDefault()
      toggle()
    } else return
    wake()
  }

  return (
    <div
      ref={frame}
      role="group"
      aria-label={title}
      tabIndex={-1}
      onPointerDownCapture={(e) => (pointer.current = e.pointerType)}
      onPointerMove={running ? wake : undefined}
      onFocus={running ? wake : undefined}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
      className={`premiere-frame overflow-hidden bg-black outline-none ${entered ? 'is-entered' : ''} ${
        big ? 'is-big' : 'glow-border rounded-xl sm:rounded-2xl'
      } ${filled ? 'is-filled' : ''} ${running && !controls ? 'cursor-none' : ''}`}
    >
      <div className="premiere-stage premiere-film" style={big ? { transform: `scale(${scale})` } : undefined}>
        {/* Taller than the frame on purpose: YouTube draws its title and logo in
            the spare space above and below the picture, which is clipped away. */}
        <div ref={mount} className="premiere-embed" />
      </div>

      {/* The shield: every click lands here, never on the embed */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10"
        onClick={entered ? onShield : undefined}
        onPointerDown={startHold}
        onPointerMove={moveHold}
        onPointerUp={endHold}
        onPointerCancel={endHold}
        onPointerLeave={endHold}
      />

      {/* Cover: hides the embed whenever it is not running */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-700 ease-[var(--ease-cine)] ${running ? 'opacity-0' : 'opacity-100'}`}
      >
        {/* Textless before and after the film, so the art's lettering never sits behind the buttons */}
        <img src={started && status !== 'ended' ? cover : (intro?.wide ?? cover)} alt="" draggable={false} className={`h-full w-full ${big ? 'object-contain' : 'object-cover'}`} />
        <div className="absolute inset-0 bg-obsidian/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-transparent to-obsidian/40" />
        <div className="cine-grain absolute inset-0" />
      </div>

      {skipped && (
        <div key={skipped.id} role="status" className={`premiere-skip ${skipped.side < 0 ? 'is-back' : 'is-forward'}`}>
          <Icon size={30}>{skipped.side < 0 ? BACK : FORWARD}</Icon>
          <span>{`${skipped.seconds} seconds`}<span className="sr-only">{skipped.side < 0 ? ' back' : ' forward'}</span></span>
        </div>
      )}

      {started && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[25] grid place-items-center">
          <span className={`premiere-mask ${status === 'playing' && masked ? '' : 'is-hidden'}`}>
            <Icon size={30}>{PAUSE}</Icon>
          </span>
        </div>
      )}

      {entered && status !== 'error' && (
        <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center">
          {waiting ? (
            <span role="status" aria-label="Loading" className="premiere-ring" />
          ) : (
            !running && (
              <div className="flex flex-col items-center gap-3 sm:gap-5">
                <button
                  ref={bigPlay}
                  type="button"
                  aria-label={status === 'ended' ? 'Watch again' : started ? 'Play' : playLabel}
                  onClick={play}
                  className="premiere-play pointer-events-auto"
                >
                  <Icon size={34}>{PLAY}</Icon>
                </button>
                {(!started || status === 'ended') && (
                  <span aria-hidden="true" className="hud-label !text-bone">{started ? 'Watch again' : playLabel}</span>
                )}
                {status === 'ended' && nextLink && (
                  <MagneticButton
                    {...(nextLink.to ? { to: nextLink.to } : { href: nextLink.href, target: '_blank', rel: 'noreferrer' })}
                    className="pointer-events-auto"
                  >
                    {next.label}
                  </MagneticButton>
                )}
              </div>
            )
          )}
        </div>
      )}

      {status === 'error' && (
        <p role="alert" className="absolute inset-0 z-30 grid place-items-center px-6 text-center text-bone">
          The video could not load. Refresh the page to try again
        </p>
      )}

      {started && prefs.on && captions.status === 'ready' && (
        <CaptionLayer
          cues={captions.cues}
          getTime={getTime}
          playing={running}
          rate={rate}
          prefs={prefs}
          lift={menu === 'captions' ? 'var(--lift-menu)' : menu ? 'var(--lift-speed)' : showControls ? 'var(--lift-bar)' : '0px'}
        />
      )}

      {started && holding && (
        <p role="status" className="boa-pill">
          <Icon size={16}>{FORWARD}</Icon> {HOLD_RATE}x speed
        </p>
      )}
      {started && !holding && silenced && running && (
        <button type="button" className="boa-pill is-button" onClick={toggleMute}>
          <Icon size={16}>{MUTED}</Icon> Tap for sound
        </button>
      )}
      {started && !holding && !silenced && resumeNote && (
        <button
          type="button"
          className="boa-pill is-button"
          onClick={() => {
            seek(0)
            setResumeNote(false)
          }}
        >
          Picked up where you left off <b>Start again</b>
        </button>
      )}

      {started && menu === 'speed' && (
        <SpeedMenu
          rate={rate}
          onPick={(speed) => {
            setRate(speed)
            setMenu(null)
          }}
        />
      )}
      {started && menu === 'captions' && <CaptionMenu prefs={prefs} update={updatePrefs} failed={captions.status === 'error'} />}

      {started && (
        <div className={`premiere-bar ${showControls ? '' : 'is-hidden'}`} inert={!showControls}>
          <ControlButton label={running ? 'Pause' : 'Play'} onClick={toggle}>
            {running ? PAUSE : PLAY}
          </ControlButton>
          <span aria-hidden="true" className="boa-time">
            {clock(time)} <span>/ {clock(duration)}</span>
          </span>
          <Scrubber
            time={time}
            duration={duration}
            onSeek={(to) => {
              seek(to)
              mask()
              wake()
            }}
          />
          <ControlButton label={muted ? 'Unmute' : 'Mute'} onClick={toggleMute} className={muted ? 'is-lit' : ''}>
            {muted ? MUTED : SOUND}
          </ControlButton>
          {captionsSrc && (
            <ControlButton
              label="Subtitles"
              aria-expanded={menu === 'captions'}
              onClick={() => setMenu((open) => (open === 'captions' ? null : 'captions'))}
              className={prefs.on ? 'is-lit' : ''}
            >
              {CAPTIONS}
            </ControlButton>
          )}
          <button
            type="button"
            aria-label={`Speed, ${rate}x`}
            aria-expanded={menu === 'speed'}
            onClick={() => setMenu((open) => (open === 'speed' ? null : 'speed'))}
            className={`premiere-control boa-rate ${rate !== 1 && !holding ? 'is-lit' : ''}`}
          >
            {rate}x
          </button>
          {resizable && (
            <ControlButton label={enlarged ? 'Fit the whole picture' : 'Fill the screen'} onClick={toggleSize}>
              {enlarged ? REDUCE : ENLARGE}
            </ControlButton>
          )}
          <ControlButton label={big ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggleFullscreen}>
            {big ? SHRINK : EXPAND}
          </ControlButton>
        </div>
      )}

      <AnimatePresence>{!entered && <Veil title={title} art={intro?.wide ?? cover} onEnter={() => setEntered(true)} />}</AnimatePresence>
      {!big && !running && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40">
          <HudCorners inset="inset-3 sm:inset-5" />
        </div>
      )}
    </div>
  )
}
