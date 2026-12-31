import { lazy } from 'react'

// A page's file can fail to arrive: a weak connection, or the site was updated
// while the visitor had it open and the old file is gone. Opening the address
// afresh fetches the current site, so that happens once before giving up.
const RETRY_KEY = 'boa-page-retry'
const RETRY_GAP = 20000

function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(RETRY_KEY)) || 0
    if (Date.now() - last < RETRY_GAP) return false
    sessionStorage.setItem(RETRY_KEY, String(Date.now()))
  } catch {
    // Without storage there is no way to stop a loop, so leave it to the visitor.
    return false
  }
  window.location.reload()
  return true
}

export function lazyPage(load) {
  return lazy(() =>
    load().catch((error) => {
      // Never settles: the browser is already on its way to a fresh copy.
      if (reloadOnce()) return new Promise(() => {})
      throw error
    }),
  )
}
