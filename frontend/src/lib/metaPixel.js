// Hybrid Meta tracking: browser pixel + server-side Conversions API, with
// deduplication built in.
//
// Every event gets ONE event_id, created here, and that same id goes to both
// channels: fbq(..., { eventID }) in the browser and /api/public/track on our
// server (which relays it to Meta's CAPI). Meta then merges the pair.
//
// Safeguards against duplicates:
//  - Meta's automatic behaviour is switched off (autoConfig + pushState
//    PageViews). Those fire events with no eventID, which can never dedupe.
//  - Page-level events are throttled so double effects can't fire twice.
//  - Purchase is never sent from here: the server creates the order, owns its
//    event_id, and queues the CAPI Purchase; the browser fires its half once,
//    using that exact id (see firePurchase).
//  - The server rejects an event_id it has already queued.
//  - If the browser pixel is blocked or switched off in admin, the server
//    event still goes out, so nothing is lost.

import { api } from '@/lib/api'
import { uuidv4, getDeviceId } from '@/lib/deviceId'
import { getFbp, getFbc } from '@/lib/metaIds'

let pixelId = null
let browserEnabled = false
let initPromise = null

function injectPixelScript(id) {
  if (window.fbq) return

  const n = window.fbq = function () {
    n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
  }
  if (!window._fbq) window._fbq = n
  n.push = n
  n.loaded = true
  n.version = '2.0'
  n.queue = []

  // Must be set before the script loads / init runs.
  n.disablePushState = true
  window.fbq('set', 'autoConfig', false, id)
  window.fbq('init', id, { external_id: getDeviceId() || undefined })

  const s = document.createElement('script')
  s.async = true
  s.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(s)
}

// Loads the pixel once (if enabled in admin). Resolves to the pixel id, or
// null when there is none / the browser pixel is switched off.
export function initMetaPixel() {
  if (!initPromise) {
    initPromise = api.getPixelId()
      .then(({ pixel_id, browser_enabled }) => {
        if (pixel_id && browser_enabled) {
          pixelId = pixel_id
          browserEnabled = true
          injectPixelScript(pixel_id)
        }
        return browserEnabled ? pixelId : null
      })
      .catch(() => null)
  }
  return initPromise
}

const DEDUPE_MS = 1500
const THROTTLED_EVENTS = new Set(['PageView', 'ViewContent', 'InitiateCheckout', 'Search'])
const lastSent = new Map()

// Never throws; tracking must never break the UI.
export async function trackEvent(eventName, { customData = {}, userData = {} } = {}) {
  try {
    if (THROTTLED_EVENTS.has(eventName)) {
      const key = `${eventName}|${window.location.href}|${JSON.stringify(customData.content_ids || [])}`
      const now = Date.now()
      if (now - (lastSent.get(key) || 0) < DEDUPE_MS) return
      lastSent.set(key, now)
    }

    const eventId = uuidv4()

    // Server channel first — it must not depend on the pixel script loading.
    api.trackEvent({
      event_name:       eventName,
      event_id:         eventId,
      event_source_url: window.location.href,
      fbp:              getFbp(),
      fbc:              getFbc(),
      external_id:      getDeviceId(),
      custom_data:      customData,
      user_data:        userData,
    }).catch(() => {})

    // Browser channel — same event_id.
    if (await initMetaPixel() && typeof window.fbq === 'function') {
      window.fbq('track', eventName, customData, { eventID: eventId })
    }
  } catch {
    // swallow — analytics must never break the app
  }
}

// Browser half of the Purchase pair. The server already queued the CAPI
// Purchase with this event_id when it created the order. Fires at most once
// per event_id, even across reloads.
export async function firePurchase({ eventId, value, items }) {
  try {
    const storeKey = `fb_purchase_${eventId}`
    try {
      if (localStorage.getItem(storeKey)) return
      localStorage.setItem(storeKey, '1')
    } catch { /* storage unavailable — still fire once for this call */ }

    if (!(await initMetaPixel()) || typeof window.fbq !== 'function') return

    window.fbq('track', 'Purchase', {
      currency:     'BDT',
      value,
      content_type: 'product',
      content_ids:  items.map(i => String(i.product_id)),
      contents:     items.map(i => ({ id: String(i.product_id), quantity: i.quantity, item_price: i.price })),
      num_items:    items.reduce((n, i) => n + i.quantity, 0),
    }, { eventID: eventId })
  } catch {
    // swallow
  }
}
