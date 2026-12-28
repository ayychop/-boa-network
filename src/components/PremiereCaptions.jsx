import { useEffect, useState } from 'react'
import { CAPTION_SIZES, CAPTION_STYLES } from '../lib/captions'

/** One subtitle line. Words before `said` have been spoken; the last of them is being spoken now. */
function Line({ words, said, style, size, voice }) {
  return (
    <p className={`cap cap-${style} cap-${size} ${voice === 'Narrator' ? 'is-narrator' : ''}`}>
      {words.map((word, i) => (
        <span
          key={i}
          className={i === said - 1 ? 'is-said is-now' : i < said ? 'is-said' : undefined}
          style={{ '--at': words.length > 1 ? i / (words.length - 1) : 0.5 }}
        >
          {word.text}{' '}
        </span>
      ))}
    </p>
  )
}

/** Follows the film and shows the line being spoken. */
export function CaptionLayer({ cues, getTime, playing, rate = 1, prefs, lift }) {
  const [now, setNow] = useState({ cue: -1, said: 0 })

  useEffect(() => {
    if (!playing) return
    let raf = 0
    // YouTube reports the time in steps, so the clock runs between them.
    let step = -1
    let stepAt = 0
    const tick = (clock) => {
      const reported = getTime()
      if (reported !== step) {
        step = reported
        stepAt = clock
      }
      const t = reported + Math.min(0.6, ((clock - stepAt) / 1000) * rate)
      const cue = cues.findIndex((c) => t >= c.start && t < c.end)
      const said = cue < 0 ? 0 : cues[cue].words.filter((word) => word.time <= t).length
      setNow((was) => (was.cue === cue && was.said === said ? was : { cue, said }))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [cues, getTime, playing, rate])

  const line = playing ? cues[now.cue] : null
  return (
    <div className="premiere-stage premiere-captions" style={{ '--lift': lift }}>
      {line && <Line key={now.cue} {...line} said={now.said} style={prefs.style} size={prefs.size} />}
    </div>
  )
}

const SAMPLE = [{ text: 'Mind' }, { text: 'States' }]

/** The subtitle panel: on or off, five looks, three sizes. */
export function CaptionMenu({ prefs, update, failed }) {
  return (
    <div role="group" aria-label="Subtitles" className="premiere-menu">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={prefs.on}
          onClick={() => update({ on: !prefs.on })}
          className="premiere-switch"
        >
          <span aria-hidden="true" className="premiere-switch-track" />
          Subtitles
        </button>
        <div role="group" aria-label="Size" className="flex">
          {CAPTION_SIZES.map(({ id, label }, i) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-pressed={prefs.size === id}
              onClick={() => update({ size: id, on: true })}
              className="premiere-size"
              style={{ fontSize: `${0.8 + i * 0.25}rem` }}
            >
              A
            </button>
          ))}
        </div>
      </div>
      {failed ? (
        <p role="alert" className="py-3 text-sm text-bone">
          Subtitles could not load. Refresh the page to try again
        </p>
      ) : (
        <div role="group" aria-label="Style" className="premiere-styles">
          {CAPTION_STYLES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-pressed={prefs.on && prefs.style === id}
              onClick={() => update({ style: id, on: true })}
              className="premiere-style"
            >
              <span aria-hidden="true" className="premiere-sample">
                <Line words={SAMPLE} said={2} style={id} size="medium" />
              </span>
              <span aria-hidden="true" className="text-[0.6875rem] text-bone/80">{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
