import { Check, ImageIcon, MessageCircle, Phone } from 'lucide-react'
import { ICONS, CtaButton, Heading, scrollToCheckout } from './sections'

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

const FONT = { fontFamily: '"Hind Siliguri", sans-serif' }

// Rounded pill button used by the emerald blocks; the colour comes from the block.
function PillButton({ label, color = '#d97706' }) {
  if (!label) return null
  return (
    <button type="button" onClick={scrollToCheckout}
      className="inline-block rounded-full px-[42px] py-[14px] text-[19px] font-bold uppercase tracking-[0.5px] text-white transition duration-300 hover:-translate-y-[3px]"
      style={{ backgroundColor: color, boxShadow: `0 10px 20px color-mix(in srgb, ${color} 30%, transparent)` }}>
      {label}
    </button>
  )
}

// Hero on a soft gradient: headline with one highlighted phrase, short text, product photo and a pill button.
export function GradientHero({ headline, highlight, headlineEnd, text, textHighlight, textEnd, image, buttonLabel, headingColor = '#065f46', highlightColor = '#d97706', accentColor = '#059669', buttonColor = '#d97706', gradFrom = '#ffffff', gradTo = '#ecfdf5' }) {
  return (
    <div className="px-[15px] py-[25px]" style={{ ...FONT, backgroundImage: `linear-gradient(135deg, ${gradFrom} 0%, ${gradTo} 100%)` }}>
      <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-[15px] min-[992px]:grid min-[992px]:grid-cols-[1.2fr_0.8fr] min-[992px]:gap-[30px]">
        <div className="text-center min-[992px]:order-1 min-[992px]:text-left">
          <h1 className="mb-2 mt-[.67em] text-[28px] font-bold leading-[1.35] min-[992px]:text-[46px]" style={{ color: headingColor }}>
            {headline}{highlight && <> <span className="font-extrabold" style={{ color: highlightColor }}>{highlight}</span></>}{headlineEnd && <> {headlineEnd}</>}
          </h1>
          <p className="mb-2 mt-4 text-[18px] text-[#475569]">
            {text}{textHighlight && <> <span className="font-extrabold" style={{ color: accentColor }}>{textHighlight}</span></>}{textEnd && <> {textEnd}</>}
          </p>
        </div>
        <div className="w-full min-[992px]:order-2 min-[992px]:row-span-2 min-[992px]:row-start-1">
          {image
            ? <img src={image} alt="" className="mb-2 block h-auto w-full rounded-[20px] object-cover shadow-[0_20px_40px_rgba(6,95,70,0.12)]" />
            : <div className="mb-2 flex aspect-square w-full items-center justify-center rounded-[20px] bg-neutral-200/70 text-neutral-400"><ImageIcon className="h-8 w-8" /></div>}
        </div>
        <div className="mt-5 text-center min-[992px]:order-3 min-[992px]:text-left"><PillButton label={buttonLabel} color={buttonColor} /></div>
      </div>
    </div>
  )
}

// Heading, one-line intro, a list of emoji points with a button on one side and a square photo on the other.
export function EmojiPoints({ title, subtitle, items = [], image, buttonLabel, headingColor = '#047857', textColor = '#1e293b', lineColor = '#065f46', buttonColor = '#d97706', bgColor = '#f0fdf4' }) {
  return (
    <div className="px-[15px] py-[20px] min-[992px]:py-[45px]" style={{ ...FONT, backgroundColor: bgColor }}>
      <div className="mx-auto max-w-[1100px]">
        <div className="text-center">
          {title && <h2 className="mb-[10px] mt-[.83em] text-[26px] font-bold" style={{ color: headingColor }}>{title}</h2>}
          {subtitle && <p className="mb-2 mt-4 text-[18px] text-[#475569]">{subtitle}</p>}
        </div>
        <div className="mt-[25px] grid grid-cols-1 items-center gap-[25px] min-[992px]:grid-cols-[1.1fr_0.9fr] min-[992px]:gap-[40px]">
          <div>
            <div className="my-[10px] text-left">
              {items.map((item, i) => (
                <div key={i} className="flex items-start gap-[14px] border-b py-[16px] text-[19px] font-medium" style={{ color: textColor, borderColor: `color-mix(in srgb, ${lineColor} 10%, transparent)` }}>
                  <span className="shrink-0 text-[24px] leading-[1.2]">{item.icon}</span>
                  <span><b>{item.title}</b>{item.title && item.text ? ' ' : ''}{item.text}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 text-center"><PillButton label={buttonLabel} color={buttonColor} /></div>
          </div>
          <div className="mt-[15px] text-center min-[992px]:mt-0">
            {image
              ? <div className="relative mx-auto aspect-square w-full max-w-[500px] overflow-hidden rounded-[20px] shadow-[0_10px_25px_rgba(6,95,70,0.08)]"><img src={image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" /></div>
              : <div className="mx-auto flex aspect-square w-full max-w-[500px] items-center justify-center rounded-[20px] bg-neutral-200/70 text-neutral-400"><ImageIcon className="h-8 w-8" /></div>}
          </div>
        </div>
      </div>
    </div>
  )
}
