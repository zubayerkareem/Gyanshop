import { useEffect } from 'react'

const TARGETS = 'h1, h2, p, img, li, details, .grid > div, .lp-cta, .aspect-video'

// Fades elements up as they scroll into view. Uses data attributes so React
// re-renders never undo it, and leaves everything visible if it can't run.
export function useReveal(rootRef, enabled, dependency) {
  useEffect(() => {
    const root = rootRef.current
    if (!enabled || !root || !('IntersectionObserver' in window)) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const show = el => {
      el.setAttribute('data-reveal', 'in')
      // Drop the attribute afterwards so hover and button effects work again.
      setTimeout(() => el.removeAttribute('data-reveal'), 1400)
    }
    const observer = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach((entry, i) => {
        observer.unobserve(entry.target)
        entry.target.style.transitionDelay = `${Math.min(i, 5) * 90}ms`
        show(entry.target)
      })
    }, { threshold: 0.1 })

    // The order form and carousel slides stay still; nested matches animate once, with their parent.
    const elements = [...root.querySelectorAll('section:not(#lp-checkout)')].flatMap(section =>
      [...section.querySelectorAll(TARGETS)].filter(el => !el.closest('.no-scrollbar') && !el.parentElement.closest(`section :is(${TARGETS})`)))
    elements.forEach(el => { el.setAttribute('data-reveal', ''); observer.observe(el) })

    return () => {
      observer.disconnect()
      elements.forEach(el => el.removeAttribute('data-reveal'))
    }
  }, [rootRef, enabled, dependency])
}
