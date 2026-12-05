// First-party Meta identifiers. The browser pixel script is no longer loaded —
// these are created here and sent to our server, which relays every event to
// Meta's Conversions API. Formats follow Meta's spec: fb.<subdomainIndex>.<ms>.<value>

function getCookie(name) {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return m ? decodeURIComponent(m[1]) : null
}

function setCookie(name, value, days = 90) {
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${days * 86400}; path=/; SameSite=Lax`
}

export function getFbp() {
  try {
    let v = getCookie('_fbp')
    if (!v) {
      v = `fb.1.${Date.now()}.${Math.floor(Math.random() * 1e10)}`
      setCookie('_fbp', v)
    }
    return v
  } catch {
    return null
  }
}

// _fbc comes from the ?fbclid= on the ad click. Must be captured on the landing
// page (later SPA navigation drops the query string), then it is kept 90 days.
export function getFbc() {
  try {
    const fbclid = new URLSearchParams(window.location.search).get('fbclid')
    const existing = getCookie('_fbc')
    if (fbclid) {
      if (existing && existing.endsWith(`.${fbclid}`)) return existing
      const v = `fb.1.${Date.now()}.${fbclid}`
      setCookie('_fbc', v)
      return v
    }
    return existing
  } catch {
    return null
  }
}
