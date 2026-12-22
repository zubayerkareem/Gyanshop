import { useEffect } from 'react'
import { useSite } from '@/context/SiteContext'

function setTag(selector, attrs, content) {
  let el = document.head.querySelector(selector)
  if (content === null || content === undefined || content === '') {
    if (el) el.remove()
    return
  }
  if (!el) {
    el = document.createElement(attrs.tag || 'meta')
    Object.entries(attrs).forEach(([k, v]) => { if (k !== 'tag') el.setAttribute(k, v) })
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export function fullTitle(page, siteName) {
  return !page || page === siteName ? siteName : `${page} | ${siteName}`
}

// Keeps the tab title and share tags right while people move around the app.
// (Link previews on Facebook/WhatsApp come from the server, see backend/seo.php.)
//   title: undefined/null = still loading, leave the current title alone
//          ''            = show just the site name
export function usePageMeta({ title, description, image, noindex = false, suffix = true } = {}) {
  const site = useSite()

  useEffect(() => {
    if (title === undefined || title === null) return
    const full = suffix ? fullTitle(title, site.name) : (title || site.name)
    const desc = description || site.description || ''
    document.title = full
    setTag('meta[name="description"]', { name: 'description' }, desc)
    setTag('meta[property="og:title"]', { property: 'og:title' }, full)
    setTag('meta[property="og:description"]', { property: 'og:description' }, desc)
    setTag('meta[property="og:site_name"]', { property: 'og:site_name' }, site.name)
    setTag('meta[property="og:url"]', { property: 'og:url' }, window.location.href)
    setTag('meta[name="twitter:title"]', { name: 'twitter:title' }, full)
    setTag('meta[name="twitter:description"]', { name: 'twitter:description' }, desc)
    if (image) {
      const abs = /^https?:\/\//i.test(image) ? image : `${window.location.origin}${image.startsWith('/') ? '' : '/'}${image}`
      setTag('meta[property="og:image"]', { property: 'og:image' }, abs)
      setTag('meta[name="twitter:image"]', { name: 'twitter:image' }, abs)
    }
    setTag('meta[name="robots"]', { name: 'robots' }, noindex ? 'noindex, nofollow' : '')
  }, [title, description, image, noindex, suffix, site.name, site.description])
}
