// Remembers how far a viewer got in each film, on their own device only.
const KEY = 'boa-resume-'
const TOO_SOON = 20 // seconds in, before there is a place worth keeping
const TOO_LATE = 25 // seconds from the end, when the film is as good as finished
const SHORT = 180 // trailers always start from the top

export function readResume(videoId) {
  try {
    return Number(localStorage.getItem(KEY + videoId)) || 0
  } catch {
    return 0
  }
}

export function clearResume(videoId) {
  try {
    localStorage.removeItem(KEY + videoId)
  } catch {
    // Private browsing: nothing was kept.
  }
}

export function saveResume(videoId, time, duration) {
  if (!duration || duration < SHORT) return
  if (time < TOO_SOON || time > duration - TOO_LATE) return clearResume(videoId)
  try {
    localStorage.setItem(KEY + videoId, String(time))
  } catch {
    // Private browsing or full storage: the film still plays.
  }
}
