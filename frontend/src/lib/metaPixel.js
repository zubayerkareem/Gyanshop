// Site-wide Meta Pixel + Conversions API bridge.
//
// - initMetaPixel() loads the base fbevents.js script once, app-wide (call
//   it once near the root of the app, e.g. App.jsx).
// - trackEvent() fires BOTH the client-side pixel event and a matching
//   server-side CAPI event (via /api/public/track) with the SAME event_id,
//   so Meta can deduplicate the two — same pattern already used for the
//   Purchase event in Checkout.jsx, just generalized.
//
// 'Purchase' is intentionally never sent through trackEvent()/track.php —
// it stays server-authoritative (fired directly from backend/api/orders.php
// right after a real order is inserted) so it can't be spoofed from the
// client. Checkout.jsx fires the client-side Purchase pixel event directly
// using the event_id the server returns.

import { api } from '@/lib/api'
import { uuidv4 } from '@/lib/deviceId'

let pixelId = null
let initPromise = null

function injectPixelScript(id) {
  if (document.getElementById('fb-pixel-script')) return

  const n = window.fbq = function (...args) { n.callMethod ? n.callMethod(...args) : n.queue.push(args) }
  if (!window._fbq) window._fbq = n
  n.push = n
  n.loaded = true
  n.version = '2.0'
  n.queue = []

  const s = document.createElement('script')
  s.id = 'fb-pixel-script'
  s.async = true
  s.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(s)

  window.fbq('init', id)
}

// Fetches the pixel ID and loads the base script. Safe to call multiple
// times — only does the work once. Returns the pixel ID (or null if none
// is configured), so callers can decide whether to fire events at all.
export function initMetaPixel() {
  if (!initPromise) {
    initPromise = api.getPixelId()
      .then(({ pixel_id }) => {
        if (pixel_id) {
          pixelId = pixel_id
          injectPixelScript(pixel_id)
        }
        return pixelId
      })
      .catch(() => null) // non-fatal — site must work with no pixel configured
  }
  return initPromise
}

// Fires a pixel/CAPI event pair. Safe to call before initMetaPixel()
// resolves — it just waits for it. Never throws; tracking must never break
// the UI.
export async function trackEvent(eventName, { customData = {}, userData = {} } = {}) {
  try {
    const id = await initMetaPixel()
    if (!id) return // no pixel configured — nothing to do

    const eventId = uuidv4()

    if (typeof window.fbq === 'function') {
      window.fbq('track', eventName, customData, { eventID: eventId })
    }

    // Fire-and-forget: don't let a slow/failed CAPI call block navigation.
    api.trackEvent({
      event_name:       eventName,
      event_id:         eventId,
      event_source_url: window.location.href,
      custom_data:      customData,
      user_data:        userData,
    }).catch(() => {})
  } catch {
    // swallow — analytics must never break the app
  }
}
