import { useCallback, useEffect, useRef, useState } from 'react'

// Everything that knows about YouTube is in this file. To move a Premiere to
// another host (Vimeo, Cloudflare Stream), write a hook with the same return shape.

let api
function loadApi() {
  api ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT)
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve(window.YT)
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      api = undefined
      script.remove()
      reject(new Error('YouTube player failed to load'))
    }
    document.head.append(script)
  })
  return api
}

const PLAYER_VARS = {
  controls: 0,
  disablekb: 1,
  enablejsapi: 1,
  fs: 0,
  iv_load_policy: 3,
  modestbranding: 1,
  playsinline: 1,
  rel: 0,
}

// Stop just short of the end, before YouTube can draw its related videos.
const END_GUARD = 0.6

// YouTube ignores requests for a quality and goes by the size of its player, so
// the player is laid out at 4K and shrunk to fit. It still steps down by itself
// when the viewer's connection can't keep up.
const FULL_WIDTH = 3840

function fitAtFullQuality(root) {
  const fit = () => {
    const shown = root.clientWidth
    if (!shown) return
    const width = Math.max(shown, FULL_WIDTH)
    root.style.setProperty('--film-width', `${width}px`)
    root.style.setProperty('--film-fit', shown / width)
  }
  fit()
  const watcher = new ResizeObserver(fit)
  watcher.observe(root)
  return () => watcher.disconnect()
}

/**
 * Drives a YouTube embed with no visible YouTube controls.
 * `mount` is a ref to an empty element; nothing loads until `enabled`.
 * status: idle | loading | playing | buffering | paused | ended | error
 */
export function useYouTubePlayer({ mount, videoId, title, enabled, startAt = 0 }) {
  const player = useRef(null)
  const ready = useRef(false)
  const wantsPlay = useRef(false)
  const ended = useRef(false)
  const [status, setStatus] = useState('idle')
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [rate, setRateState] = useState(1)
  // True while the film runs silently because the browser refused sound.
  const [silenced, setSilenced] = useState(false)

  useEffect(() => {
    const root = mount.current
    if (!enabled || !root) return
    let gone = false
    const host = document.createElement('div')
    root.append(host)
    const stopFitting = fitAtFullQuality(root)

    loadApi()
      .then((YT) => {
        if (gone) return
        const S = YT.PlayerState
        player.current = new YT.Player(host, {
          host: 'https://www.youtube-nocookie.com',
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { ...PLAYER_VARS, start: Math.floor(startAt), origin: window.location.origin },
          events: {
            onReady: ({ target }) => {
              const frame = target.getIframe()
              frame.title = title
              frame.tabIndex = -1
              ready.current = true
              setDuration(target.getDuration())
              if (wantsPlay.current) target.playVideo()
            },
            onStateChange: ({ data, target }) => {
              if (data === S.PLAYING) {
                setStarted(true)
                setMuted(target.isMuted())
                setDuration(target.getDuration())
                setStatus('playing')
              } else if (data === S.BUFFERING) setStatus((s) => (s === 'playing' || s === 'buffering' ? 'buffering' : 'loading'))
              else if (data === S.PAUSED) setStatus(ended.current ? 'ended' : 'paused')
              else if (data === S.ENDED) {
                ended.current = true
                setStatus('ended')
              }
            },
            onError: () => setStatus('error'),
            // The browser refused sound without a tap on the video itself:
            // start silent, and the mute button brings the sound back.
            onAutoplayBlocked: ({ target }) => {
              target.mute()
              setMuted(true)
              setSilenced(true)
              target.playVideo()
            },
          },
        })
      })
      .catch(() => !gone && setStatus('error'))

    return () => {
      gone = true
      stopFitting()
      ready.current = false
      wantsPlay.current = false
      ended.current = false
      player.current?.destroy?.()
      player.current = null
      root.replaceChildren()
      setStatus('idle')
      setStarted(false)
      setTime(0)
    }
  }, [mount, videoId, title, enabled, startAt])

  // Progress, and the guard that stops before YouTube's end screen.
  useEffect(() => {
    if (status !== 'playing') return
    const id = setInterval(() => {
      const p = player.current
      if (!p?.getCurrentTime) return
      const now = p.getCurrentTime()
      const total = p.getDuration()
      setTime(now)
      if (total && now >= total - END_GUARD * Math.max(1, p.getPlaybackRate())) {
        ended.current = true
        p.pauseVideo()
        setStatus('ended')
      }
    }, 250)
    return () => clearInterval(id)
  }, [status])

  const play = useCallback(() => {
    wantsPlay.current = true
    if (!ready.current) return setStatus('loading')
    if (ended.current) {
      ended.current = false
      player.current.seekTo(0, true)
      setTime(0)
    }
    setStatus((s) => (s === 'paused' ? s : 'loading'))
    player.current.playVideo()
  }, [])

  const pause = useCallback(() => {
    wantsPlay.current = false
    if (ready.current) player.current.pauseVideo()
  }, [])

  const toggleMute = useCallback(() => {
    if (!ready.current) return
    const next = !player.current.isMuted()
    next ? player.current.mute() : player.current.unMute()
    setMuted(next)
    setSilenced(false)
  }, [])

  const setRate = useCallback((next) => {
    if (!ready.current) return
    player.current.setPlaybackRate(next)
    setRateState(next)
  }, [])

  const seek = useCallback((seconds) => {
    if (!ready.current) return
    ended.current = false
    player.current.seekTo(seconds, true)
    setTime(seconds)
  }, [])

  const getTime = useCallback(() => player.current?.getCurrentTime?.() ?? 0, [])

  return { getTime, status, started, muted, silenced, time, duration, rate, play, pause, toggleMute, seek, setRate }
}
