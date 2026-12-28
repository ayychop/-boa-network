import { useCallback, useEffect, useRef, useState } from 'react'

// Resizing the film in fullscreen. `amount` runs from 0 (the whole frame) to 1
// (the picture fills the screen), so it still fits when a phone is turned.

const FRAME = 16 / 9
// Held upright, filling a phone would leave only a sliver of the film.
const MAX_SCALE = 2

const clamp = (n) => Math.min(1, Math.max(0, n))
// Near either end it settles, so a pinch never stops just short.
const settle = (n) => (n < 0.12 ? 0 : n > 0.88 ? 1 : n)

/** `picture` is the shape of the film inside the 16:9 video, without any black bars it carries. */
function fillScale(picture) {
  const width = Math.min(window.innerWidth, window.innerHeight * FRAME)
  return Math.min(MAX_SCALE, Math.max(window.innerWidth / width, (window.innerHeight * picture) / width))
}

export function useFilmSize(frame, active, picture = FRAME) {
  const [amount, setAmount] = useState(0)
  const [max, setMax] = useState(1)
  const latest = useRef({ amount, max })
  latest.current = { amount, max }
  const pinchedAt = useRef(0)

  useEffect(() => {
    if (!active) return
    const measure = () => setMax(fillScale(picture))
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [active, picture])

  useEffect(() => {
    const el = frame.current
    if (!active || !el) return
    const touches = new Map()
    let from = null

    const begin = (distance) => {
      const now = latest.current
      from = { distance, scale: 1 + (now.max - 1) * now.amount }
    }
    const pinch = (distance) => {
      const range = latest.current.max - 1
      if (range > 0) setAmount(clamp(((from.scale * distance) / from.distance - 1) / range))
      pinchedAt.current = Date.now()
    }
    const spread = () => {
      const [a, b] = [...touches.values()]
      return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
    }

    const onDown = (e) => {
      if (e.pointerType !== 'touch') return
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (touches.size === 2) begin(spread())
    }
    const onMove = (e) => {
      if (!touches.has(e.pointerId)) return
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (touches.size === 2 && from) pinch(spread())
    }
    const onUp = (e) => {
      if (!touches.delete(e.pointerId) || !from) return
      from = null
      setAmount(settle)
    }
    // A trackpad pinch: Chrome, Edge and Firefox send it as a wheel, Safari as a gesture.
    const onWheel = (e) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      setAmount((n) => clamp(n - e.deltaY * 0.02))
    }
    const onGesture = (e) => {
      e.preventDefault()
      if (touches.size) return
      if (e.type === 'gesturestart') begin(1)
      else if (e.type === 'gesturechange' && from) pinch(e.scale)
      else {
        from = null
        setAmount(settle)
      }
    }

    const events = [
      ['pointerdown', onDown],
      ['pointermove', onMove],
      ['pointerup', onUp],
      ['pointercancel', onUp],
      ['wheel', onWheel],
      ['gesturestart', onGesture],
      ['gesturechange', onGesture],
      ['gestureend', onGesture],
    ]
    events.forEach(([type, fn]) => el.addEventListener(type, fn, { passive: false }))
    return () => events.forEach(([type, fn]) => el.removeEventListener(type, fn))
  }, [active, frame])

  const toggleSize = useCallback(() => setAmount((n) => (n > 0.5 ? 0 : 1)), [])
  const nudgeSize = useCallback((by) => setAmount((n) => clamp(n + by)), [])
  // The tap that ends a pinch must not pause the film.
  const justPinched = useCallback(() => Date.now() - pinchedAt.current < 400, [])

  return { scale: active ? 1 + (max - 1) * amount : 1, enlarged: amount > 0.5, resizable: active && max > 1.02, toggleSize, nudgeSize, justPinched }
}
