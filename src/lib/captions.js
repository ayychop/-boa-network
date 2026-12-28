import { useCallback, useEffect, useState } from 'react'

// Subtitles for the Premiere player. We draw them ourselves, so they can be
// styled and each word can light up as it is spoken.

export const CAPTION_STYLES = [
  { id: 'cinema', label: 'Cinema' },
  { id: 'gold', label: 'Gold' },
  { id: 'pulse', label: 'Pulse' },
  { id: 'twins', label: 'Twins' },
  { id: 'glass', label: 'Glass' },
]
export const CAPTION_SIZES = [
  { id: 'small', label: 'Small' },
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
]

const seconds = (stamp) => stamp.split(':').reduce((total, part) => total * 60 + Number(part), 0)

/** Reads a WebVTT file. Words without their own time are spread across the line. */
export function parseCaptions(text) {
  const cues = []
  for (const block of text.replace(/\r/g, '').split(/\n{2,}/)) {
    const lines = block.split('\n')
    const at = lines.findIndex((line) => line.includes('-->'))
    if (at < 0) continue
    const [start, end] = lines[at].split('-->').map((part) => seconds(part.trim().split(/\s/)[0]))
    const body = lines.slice(at + 1).join(' ')
    const voice = body.match(/<v ([^>]+)>/)?.[1]
    const words = []
    let time = null
    for (const token of body.replace(/<\/?v[^>]*>/g, '').match(/<[\d:.]+>|[^\s<]+/g) ?? []) {
      if (token.startsWith('<')) time = seconds(token.slice(1, -1))
      else {
        words.push({ text: token, time })
        time = null
      }
    }
    if (!words.length) continue
    words[0].time ??= start
    if (words.slice(1).every((word) => word.time === null)) {
      words.forEach((word, i) => (word.time = start + ((end - start) * 0.85 * i) / words.length))
    } else {
      words.forEach((word, i) => (word.time ??= words[i - 1].time))
    }
    cues.push({ start, end, voice, words })
  }
  return cues
}

const PREFS_KEY = 'boa-captions'
const DEFAULTS = { on: false, style: 'cinema', size: 'medium' }

function readPrefs() {
  try {
    const saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(PREFS_KEY)) }
    return {
      on: saved.on === true,
      style: CAPTION_STYLES.some((s) => s.id === saved.style) ? saved.style : DEFAULTS.style,
      size: CAPTION_SIZES.some((s) => s.id === saved.size) ? saved.size : DEFAULTS.size,
    }
  } catch {
    return DEFAULTS
  }
}

/** The viewer's subtitle choices, remembered on their device. */
export function useCaptionPrefs() {
  const [prefs, setPrefs] = useState(readPrefs)
  const update = useCallback((change) => setPrefs((now) => ({ ...now, ...change })), [])
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      // Private browsing: the choice lasts for this visit only.
    }
  }, [prefs])
  return [prefs, update]
}

/** status: none | loading | ready | error */
export function useCaptions(src, enabled) {
  const [state, setState] = useState({ status: src ? 'loading' : 'none', cues: [] })
  useEffect(() => {
    if (!src || !enabled) return
    const stop = new AbortController()
    fetch(src, { signal: stop.signal })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`Subtitles: ${res.status}`))))
      .then((text) => {
        const cues = parseCaptions(text)
        setState({ status: cues.length ? 'ready' : 'error', cues })
      })
      .catch((error) => {
        if (stop.signal.aborted) return
        console.error(error)
        setState({ status: 'error', cues: [] })
      })
    return () => stop.abort()
  }, [src, enabled])
  return state
}
