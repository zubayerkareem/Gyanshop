import { useEffect, useRef, useState } from 'react'
import { useReveal } from './useReveal'
import { SECTION_TYPES } from './registry'
import LandingCheckout from './LandingCheckout'
import { scrollToCheckout } from './sections'

export default function LandingRenderer({ page, preview = false, selectedId, onSelect }) {
  const settings = page.settings || {}
  const [atCheckout, setAtCheckout] = useState(false)
  const rootRef = useRef(null)
  // Off in the builder preview, so editing is never hidden behind an animation.
  const animate = !preview && settings.animations !== 'off'
  useReveal(rootRef, animate, page.sections)

  useEffect(() => {
    const el = document.getElementById('lp-checkout')
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setAtCheckout(entry.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [page.sections])

  const dots = settings.dotted !== false
    ? { backgroundImage: 'radial-gradient(circle, #edf0f2 1px, transparent 1px)', backgroundSize: '14px 14px' }
    : {}

  return (
    <div ref={rootRef} className={`${animate ? 'lp-anim' : ''} min-h-screen overflow-x-hidden bg-white text-neutral-900 ${settings.headingPill ? 'lp-pill' : ''}`} style={{
      '--lp': settings.primary || '#e46e8b',
      '--lp-btn': settings.button || undefined, '--lp-btn-text': settings.buttonText || undefined,
      '--lp-bar': settings.barColor || undefined, '--lp-bar-text': settings.barText || undefined,
      '--lp-h': settings.headingPill ? '#fff' : settings.headingColor || undefined,
      '--lp-price': settings.priceColor || undefined,
      backgroundColor: settings.bg || undefined, color: settings.textColor || undefined,
      ...dots,
    }}>
      {page.sections.filter(s => s.enabled && SECTION_TYPES[s.type]).map(section => {
        const Component = SECTION_TYPES[section.type].Component
        const style = section.style || {}
        // '#fff7f9' is the fixed pink that earlier pages saved; treat it as a tint too.
        const legacyTint = style.bg === '#fff7f9'
        const background = style.bg && !legacyTint ? style.bg
          : style.tint || legacyTint ? 'color-mix(in srgb, var(--lp) 6%, white)' : undefined
        return (
          <section key={section.id} id={section.type === 'checkout' ? 'lp-checkout' : `lp-${section.id}`}
            onClickCapture={preview ? () => onSelect?.(section.id) : undefined}
            className={preview && selectedId === section.id ? 'outline outline-2 -outline-offset-2 outline-blue-500' : ''}
            style={{
              backgroundColor: background,
              backgroundImage: style.bgImage ? `url("${style.bgImage}")` : undefined,
              backgroundSize: 'cover',
              color: style.textColor || undefined,
              paddingTop: Number(style.padding ?? 32), paddingBottom: Number(style.padding ?? 32),
            }}>
            <div className={style.full ? '' : 'mx-auto px-4'} style={style.full ? undefined : { maxWidth: Number(style.maxWidth) || 1140 }}>
              {section.type === 'checkout'
                ? <LandingCheckout page={page} props={section.props} preview={preview} />
                : <Component {...section.props} />}
            </div>
          </section>
        )
      })}

      {settings.footerText && <footer className="bg-black px-4 py-4 text-center text-xs text-white/70">{settings.footerText}</footer>}

      {settings.stickyCta && !atCheckout && (
        <>
          <div className="h-16 md:hidden" />
          <div className="lp-sticky fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white p-2 md:hidden">
            <div className="flex items-center gap-3">
              {settings.stickyPrice && (
                <p className="shrink-0 text-neutral-900">{settings.stickyOldPrice && <s className="mr-2 text-xs text-neutral-400">{settings.stickyOldPrice}</s>}<b className="text-xl">{settings.stickyPrice}</b></p>
              )}
              <button type="button" onClick={scrollToCheckout} className="lp-shine min-w-0 flex-1 rounded-md bg-[var(--lp-btn,var(--lp))] py-3 font-bold text-[var(--lp-btn-text,#fff)]">{settings.stickyLabel || 'অর্ডার করুন'}</button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
