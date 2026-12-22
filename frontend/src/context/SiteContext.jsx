import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '@/lib/api'

const FALLBACK = 'আমার শপ'

// The server writes <meta property="og:site_name"> into every page, so the first
// paint already has the right name even before the API answers.
function initialSite() {
  const fromHead = typeof document !== 'undefined'
    ? document.querySelector('meta[property="og:site_name"]')?.getAttribute('content')
    : ''
  return { name: fromHead || FALLBACK, logo_url: '', description: '' }
}

const SiteContext = createContext({ ...initialSite(), loaded: false })

export function SiteProvider({ children }) {
  const [site, setSite] = useState(() => ({ ...initialSite(), loaded: false }))

  useEffect(() => {
    api.getSite()
      .then(d => setSite({ name: d.name || FALLBACK, logo_url: d.logo_url || '', description: d.description || '', loaded: true }))
      .catch(() => setSite(s => ({ ...s, loaded: true })))
  }, [])

  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>
}

export function useSite() {
  return useContext(SiteContext)
}
