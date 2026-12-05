import { useEffect, useRef, useState } from 'react'
import { Check, X, ChevronLeft, ChevronRight, ChevronDown, ImageIcon, Play, Truck, Banknote, ShieldCheck, RefreshCw, Star, Gift, Headphones } from 'lucide-react'

export const ICONS = { truck: Truck, cash: Banknote, shield: ShieldCheck, refresh: RefreshCw, star: Star, gift: Gift, support: Headphones, check: Check }

export const scrollToCheckout = () => document.getElementById('lp-checkout')?.scrollIntoView({ behavior: 'smooth' })

export function CtaButton({ label }) {
  if (!label) return null
  return (
    <div className="mt-6 flex justify-center">
      <button type="button" onClick={scrollToCheckout}
        className="lp-cta relative min-w-[220px] rounded-full bg-[var(--lp-btn,var(--lp))] px-10 py-3.5 text-lg font-bold text-[var(--lp-btn-text,#fff)] transition-transform hover:scale-105 sm:text-xl">
        {label}
      </button>
    </div>
  )
}

export function Heading({ title, subtitle }) {
  return (
    <>
      {title && <h2 className="lp-heading text-center text-3xl font-bold leading-tight text-[var(--lp-h,var(--lp))] sm:text-5xl">{title}</h2>}
      {subtitle && <p className="mt-3 text-center text-sm font-medium opacity-80 sm:text-base">{subtitle}</p>}
    </>
  )
}

function youtubeId(url = '') {
  return url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/)?.[1] || null
}

function Video({ url }) {
  const [playing, setPlaying] = useState(false)
  const yt = youtubeId(url)
  const frame = 'aspect-video w-full overflow-hidden rounded-[20px] border border-neutral-900 bg-black'
  if (!url) {
    return <div className={`${frame} flex flex-col items-center justify-center gap-2 text-white/60`}><Play className="h-12 w-12" /><span className="text-xs">ভিডিও লিংক যোগ করুন</span></div>
  }
  if (!yt) return <div className={frame}><video src={url} controls playsInline className="h-full w-full" /></div>
  return (
    <div className={frame}>
      {playing
        ? <iframe src={`https://www.youtube.com/embed/${yt}?autoplay=1&rel=0`} title="video" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full" />
        : (
          <button type="button" onClick={() => setPlaying(true)} className="relative h-full w-full" aria-label="ভিডিও চালান">
            <img src={`https://img.youtube.com/vi/${yt}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />
            <span className="absolute left-1/2 top-1/2 flex h-12 w-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-[#ff0033]"><Play className="h-6 w-6 fill-white text-white" /></span>
          </button>
        )}
    </div>
  )
}

// Auto-sliding image carousel: `perView` on desktop, `perViewMobile` on phones.
function Carousel({ images, perView = 3, perViewMobile = 1, autoplay = true, aspect = 'aspect-square', fit = 'object-cover' }) {
  const ref = useRef(null)
  const [active, setActive] = useState(0)
  const list = images?.length ? images : Array(perView).fill('')
  const step = () => (ref.current?.firstElementChild?.offsetWidth || 1) + 12

  const go = dir => {
    const el = ref.current
    if (!el) return
    const end = el.scrollLeft >= el.scrollWidth - el.clientWidth - 4
    el.scrollTo({ left: dir > 0 && end ? 0 : el.scrollLeft + dir * step(), behavior: 'smooth' })
  }

  useEffect(() => {
    if (!autoplay || list.length <= perViewMobile) return
    const t = setInterval(() => go(1), 3500)
    return () => clearInterval(t)
  }, [autoplay, list.length, perViewMobile])

  return (
    <div style={{ '--pv': perView, '--pvm': perViewMobile }}>
      <div className="relative">
        <div ref={ref} onScroll={e => setActive(Math.round(e.currentTarget.scrollLeft / step()))} className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto">
          {list.map((src, i) => (
            <div key={i} className="lp-slide shrink-0 snap-start overflow-hidden rounded-lg border border-neutral-200">
              {src
                ? <img src={src} alt="" loading="lazy" className={`w-full ${aspect} ${fit}`} />
                : <div className={`flex items-center justify-center bg-neutral-100 text-neutral-400 ${aspect}`}><ImageIcon className="h-8 w-8" /></div>}
            </div>
          ))}
        </div>
        {list.length > perViewMobile && (
          <>
            <button type="button" aria-label="আগের" onClick={() => go(-1)} className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1 shadow"><ChevronLeft className="h-4 w-4" /></button>
            <button type="button" aria-label="পরের" onClick={() => go(1)} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-1 shadow"><ChevronRight className="h-4 w-4" /></button>
          </>
        )}
      </div>
      {list.length > perViewMobile && (
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {list.map((_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === active ? 'bg-neutral-900' : 'bg-neutral-300'}`} />)}
        </div>
      )}
    </div>
  )
}

export function Hero({ videoUrl, image, badge, headline, subheadline, oldPrice, newPrice, saveText, trustLine, buttonLabel }) {
  return (
    <div className="text-center">
      <div className="mx-auto max-w-[890px]">
        {image && !videoUrl ? <img src={image} alt={headline} className="w-full rounded-[20px]" /> : <Video url={videoUrl} />}
      </div>
      {badge && <span className="mt-5 inline-block rounded-full border border-[color-mix(in_srgb,var(--lp)_30%,white)] bg-[color-mix(in_srgb,var(--lp)_7%,white)] px-5 py-1.5 text-sm font-bold text-[var(--lp)]">{badge}</span>}
      {headline && <h1 className="mt-4 text-3xl font-bold leading-tight text-[var(--lp)] sm:text-6xl sm:leading-tight">{headline}</h1>}
      {subheadline && <p className="mt-3 text-sm font-medium text-neutral-600 sm:text-[17px]">{subheadline}</p>}
      {newPrice && (
        <div className="mt-5 inline-flex max-w-full flex-wrap items-center justify-center gap-3 rounded-full border border-[var(--lp)] bg-white px-5 py-3">
          {oldPrice && <s className="text-neutral-400">{oldPrice}</s>}
          <span className="rounded-md bg-[var(--lp)] px-5 py-2 text-lg font-bold text-white">{newPrice}</span>
          {saveText && <span className="text-sm font-bold text-[var(--lp)]">{saveText}</span>}
        </div>
      )}
      {trustLine && <p className="mt-5 text-base text-[var(--lp)] sm:text-xl">{trustLine}</p>}
      <CtaButton label={buttonLabel} />
    </div>
  )
}

export function Gallery({ title, subtitle, images, autoplay = true, buttonLabel }) {
  return (
    <>
      <Heading title={title} subtitle={subtitle} />
      <div className="mt-6"><Carousel images={images} autoplay={autoplay} /></div>
      <CtaButton label={buttonLabel} />
    </>
  )
}

export function Features({ title, items = [], buttonLabel }) {
  return (
    <>
      <Heading title={title} />
      <div className="mx-auto grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item, i) => {
          const Icon = ICONS[item.icon] || Check
          return (
            <div key={i} className="flex items-center gap-3 rounded-lg bg-green-50 p-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border-2 border-green-600 text-green-600"><Icon className="h-6 w-6" /></span>
              <div className="min-w-0">
                <p className="text-lg font-bold text-green-600">{item.title}</p>
                <p className="text-xs text-neutral-700">{item.text}</p>
              </div>
            </div>
          )
        })}
      </div>
      <CtaButton label={buttonLabel} />
    </>
  )
}

export function Comparison({ leftTitle, rightBadge, rightTitle, rows = [] }) {
  const cell = 'flex min-w-0 items-center gap-2 rounded-lg bg-white text-neutral-900 p-3 text-xs shadow-sm sm:text-sm'
  const dot = 'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white'
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-3 grid grid-cols-2 items-end gap-2 text-center font-bold">
        <p>{leftTitle}</p>
        <div>
          {rightBadge && <span className="rounded-full bg-green-50 px-3 py-0.5 text-xs text-green-700">{rightBadge}</span>}
          <p className="text-red-600">{rightTitle}</p>
        </div>
      </div>
      <div className="space-y-2 rounded-xl bg-neutral-100 p-2">
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-2 gap-2">
            <div className={cell}><span className={`${dot} bg-red-500`}><X className="h-3 w-3" /></span><span className="min-w-0">{row.left}</span></div>
            <div className={cell}><span className={`${dot} bg-green-600`}><Check className="h-3 w-3" /></span><span className="min-w-0">{row.right}</span></div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Reviews({ title, images, autoplay }) {
  return (
    <>
      <Heading title={title} />
      <div className="mt-6"><Carousel images={images} perView={5} perViewMobile={2} autoplay={autoplay} aspect="aspect-[1/2]" fit="object-contain bg-white" /></div>
    </>
  )
}

export function Offer({ title, subtitle, images, autoplay, buttonLabel }) {
  return (
    <>
      <Heading title={title} subtitle={subtitle} />
      <div className="mt-6"><Carousel images={images} autoplay={autoplay} /></div>
      <CtaButton label={buttonLabel} />
    </>
  )
}

export function RichText({ html }) {
  return (
    <div className="mx-auto max-w-3xl leading-relaxed [&_a]:underline [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5"
      dangerouslySetInnerHTML={{ __html: html || '' }} />
  )
}

export function Benefits({ title, items = [], buttonLabel }) {
  return (
    <>
      <Heading title={title} />
      <ul className="mx-auto mt-6 max-w-2xl space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-white p-3 text-neutral-900">
            <Check className="mt-0.5 h-5 w-5 shrink-0 text-green-600" /><span>{item.text}</span>
          </li>
        ))}
      </ul>
      <CtaButton label={buttonLabel} />
    </>
  )
}

export function VideoSection({ title, videoUrl, buttonLabel }) {
  return (
    <>
      <Heading title={title} />
      <div className="mx-auto mt-6 max-w-[890px]"><Video url={videoUrl} /></div>
      <CtaButton label={buttonLabel} />
    </>
  )
}

export function Faq({ title, items = [] }) {
  return (
    <>
      <Heading title={title} />
      <div className="mx-auto mt-6 max-w-2xl space-y-2">
        {items.map((item, i) => (
          <details key={i} className="group rounded-lg border border-neutral-200 bg-white p-4 text-neutral-900">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
              {item.question}<ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 whitespace-pre-line text-sm text-neutral-600">{item.answer}</p>
          </details>
        ))}
      </div>
    </>
  )
}

export function Countdown({ title, endsAt }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, (new Date(endsAt).getTime() || 0) - now) / 1000
  const parts = [['দিন', left / 86400], ['ঘণ্টা', (left / 3600) % 24], ['মিনিট', (left / 60) % 60], ['সেকেন্ড', left % 60]]
  return (
    <>
      <Heading title={title} />
      <div className="mt-5 flex justify-center gap-2 sm:gap-4">
        {parts.map(([label, value]) => (
          <div key={label} className="w-16 rounded-lg bg-[var(--lp)] py-2 text-center text-white sm:w-20">
            <p className="text-2xl font-bold">{Math.floor(value).toLocaleString('bn-BD', { minimumIntegerDigits: 2 })}</p>
            <p className="text-[11px]">{label}</p>
          </div>
        ))}
      </div>
    </>
  )
}

export function Button({ label }) {
  return <CtaButton label={label} />
}
