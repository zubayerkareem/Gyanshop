import { Check, ImageIcon, MessageCircle, Phone } from 'lucide-react'
import { ICONS, CtaButton, Heading } from './sections'

function Picture({ src, className = '', aspect = 'aspect-square' }) {
  if (src) return <img src={src} alt="" loading="lazy" className={`w-full ${className}`} />
  return <div className={`flex w-full items-center justify-center bg-neutral-200/70 text-neutral-400 ${aspect} ${className}`}><ImageIcon className="h-8 w-8" /></div>
}

// Phone, WhatsApp and Messenger buttons; each appears only when filled in.
export function ContactButtons({ phone, whatsapp, messenger, align = 'center' }) {
  const base = 'flex items-center gap-2 rounded-lg px-5 py-3 text-sm font-bold text-white'
  if (!phone && !whatsapp && !messenger) return null
  return (
    <div className={`mt-4 flex flex-wrap gap-2 ${align === 'left' ? 'justify-center md:justify-start' : 'justify-center'}`}>
      {phone && <a href={`tel:${phone}`} className={`${base} bg-[#4a2410]`}><Phone className="h-4 w-4" />{phone}</a>}
      {whatsapp && <a href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className={`${base} bg-[#16a34a]`}><MessageCircle className="h-4 w-4" />হোয়াটসঅ্যাপ</a>}
      {messenger && <a href={`https://m.me/${encodeURIComponent(messenger)}`} target="_blank" rel="noopener noreferrer" className={`${base} bg-[#0866ff]`}><MessageCircle className="h-4 w-4" />মেসেঞ্জারে নক দিন</a>}
    </div>
  )
}

export function AnnounceBar({ text }) {
  if (!text) return null
  return <p className="bg-[var(--lp)] px-4 py-2.5 text-center text-sm font-bold text-white sm:text-lg" style={{ background: 'var(--lp-bar, var(--lp))', color: 'var(--lp-bar-text, #fff)' }}>{text}</p>
}

// Banner pill plus a large headline whose parts can each have their own colour.
export function Headline({ logo, banner, parts = [], subtitle, buttonLabel }) {
  return (
    <div className="mx-auto max-w-4xl text-center">
      {logo && <img src={logo} alt="" className="mx-auto mb-5 h-14 object-contain" />}
      {banner && <p className="mx-auto mb-6 w-fit max-w-full rounded-lg bg-[var(--lp)] px-5 py-3 text-lg font-bold text-white sm:text-2xl">{banner}</p>}
      <h1 className="text-3xl font-bold leading-snug sm:text-5xl sm:leading-snug">
        {parts.map((part, i) => <span key={i} style={{ color: part.color || undefined }}>{part.text} </span>)}
      </h1>
      {subtitle && <p className="mt-4 text-base font-medium opacity-80">{subtitle}</p>}
      <CtaButton label={buttonLabel} />
    </div>
  )
}

export function SplitHero({ badge, headline, highlight, text, bullets = [], image, imageSide, price, oldPrice, priceNote, buttonLabel, phone, whatsapp, messenger }) {
  return (
    <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
      <div className={`min-w-0 ${imageSide === 'left' ? 'md:order-1' : 'md:order-2'}`}>
        <Picture src={image} className="rounded-2xl shadow-lg" />
      </div>
      <div className={`min-w-0 text-center md:text-left ${imageSide === 'left' ? 'md:order-2' : 'md:order-1'}`}>
        {badge && <span className="inline-block rounded-full bg-[color-mix(in_srgb,var(--lp)_18%,white)] px-4 py-1.5 text-xs font-bold text-neutral-900">{badge}</span>}
        <h1 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">
          {headline}{' '}
          {highlight && <span className="bg-[linear-gradient(transparent_62%,color-mix(in_srgb,var(--lp)_55%,transparent)_62%)]">{highlight}</span>}
        </h1>
        {text && <p className="mt-4 whitespace-pre-line text-sm opacity-80 sm:text-base">{text}</p>}
        {bullets.length > 0 && (
          <ul className="mt-4 inline-block space-y-2 text-left text-sm">
            {bullets.map((b, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lp)]" />{b.text}</li>)}
          </ul>
        )}
        {price && (
          <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-4 text-neutral-900">
            <p><span className="text-3xl font-bold">{price}</span> {oldPrice && <s className="ml-2 text-neutral-400">{oldPrice}</s>}</p>
            {priceNote && <p className="mt-1 text-xs text-neutral-600">{priceNote}</p>}
          </div>
        )}
        <div className="md:[&>div]:justify-start"><CtaButton label={buttonLabel} /></div>
        <ContactButtons phone={phone} whatsapp={whatsapp} messenger={messenger} align="left" />
      </div>
    </div>
  )
}

export function ImageBlock({ image, caption, buttonLabel }) {
  return (
    <div className="mx-auto max-w-xl text-center">
      <Picture src={image} className="rounded-xl" />
      {caption && <p className="mt-4 text-lg font-bold sm:text-xl">{caption}</p>}
      <CtaButton label={buttonLabel} />
    </div>
  )
}

export function PriceBlock({ title, oldLabel, oldPrice, newLabel, newPrice, note, buttonLabel }) {
  return (
    <div className="text-center">
      <Heading title={title} />
      {oldPrice && <p className="mt-4 text-lg font-bold">{oldLabel} <s className="text-red-500 decoration-2">{oldPrice}</s></p>}
      {newPrice && <p className="mt-2 text-2xl font-bold text-[var(--lp-price,var(--lp))] sm:text-3xl">{newLabel} {newPrice}</p>}
      {note && <p className="mt-2 text-sm font-medium opacity-80">{note}</p>}
      <CtaButton label={buttonLabel} />
    </div>
  )
}

export function Cards({ title, subtitle, items = [], buttonLabel }) {
  return (
    <>
      <Heading title={title} subtitle={subtitle} />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        {items.map((item, i) => {
          const Icon = ICONS[item.icon]
          return (
            <div key={i} className="overflow-hidden rounded-xl border border-neutral-200 bg-white text-center text-neutral-900 shadow-sm">
              {item.image
                ? <img src={item.image} alt={item.title || ''} loading="lazy" className="aspect-square w-full object-cover" />
                : Icon && <span className="mx-auto mt-4 flex h-12 w-12 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--lp)_14%,white)] text-[var(--lp)]"><Icon className="h-6 w-6" /></span>}
              <div className="p-3">
                <p className="font-bold">{item.title}</p>
                {item.text && <p className="mt-1 text-xs text-neutral-600">{item.text}</p>}
              </div>
            </div>
          )
        })}
      </div>
      <CtaButton label={buttonLabel} />
    </>
  )
}

export function Steps({ title, items = [], buttonLabel }) {
  return (
    <>
      <Heading title={title} />
      <ol className="mx-auto mt-6 max-w-2xl space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 rounded-xl border border-neutral-200 bg-white p-4 text-neutral-900">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--lp)] text-sm font-bold text-white">{(i + 1).toLocaleString('bn-BD')}</span>
            <div className="min-w-0"><p className="font-bold">{item.title}</p>{item.text && <p className="text-sm text-neutral-600">{item.text}</p>}</div>
          </li>
        ))}
      </ol>
      <CtaButton label={buttonLabel} />
    </>
  )
}

export function Contact({ title, phone, whatsapp, messenger }) {
  return (
    <>
      <Heading title={title} />
      <ContactButtons phone={phone} whatsapp={whatsapp} messenger={messenger} />
    </>
  )
}

// Hand-written markup with its own stylesheet, for pages copied pixel for pixel.
// The admin who edits the page is trusted, as with the rich-text section.
export function CustomHtml({ html, css }) {
  return (
    <div className="lp-custom" style={{ fontFamily: '"Hind Siliguri", sans-serif' }}>
      {/* The store's base styles reset margins; copied pages expect the browser's own. */}
      <style dangerouslySetInnerHTML={{ __html: `.lp-custom h1{margin-top:.67em}.lp-custom h2{margin-top:.83em}.lp-custom p{margin-top:1em}${css || ''}` }} />
      <div dangerouslySetInnerHTML={{ __html: html || '' }} />
    </div>
  )
}
