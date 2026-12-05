import { useEffect, useState } from 'react'
import LandingRenderer from '@/landing/LandingRenderer'

// Rendered inside the builder's iframe; receives the unsaved draft by postMessage.
export default function LandingPreview() {
  const [state, setState] = useState(null)

  useEffect(() => {
    function onMessage(e) {
      if (e.origin !== window.location.origin || e.source !== window.parent) return
      if (e.data?.type === 'lp-draft') setState(e.data)
      if (e.data?.type === 'lp-scroll') document.getElementById(e.data.anchor)?.scrollIntoView({ behavior: 'smooth' })
    }
    window.addEventListener('message', onMessage)
    window.parent.postMessage({ type: 'lp-ready' }, window.location.origin)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  if (!state) return null
  return (
    <LandingRenderer page={state.page} preview selectedId={state.selectedId}
      onSelect={id => window.parent.postMessage({ type: 'lp-select', id }, window.location.origin)} />
  )
}
