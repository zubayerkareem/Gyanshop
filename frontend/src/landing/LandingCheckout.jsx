import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Minus, Plus, ImageIcon } from 'lucide-react'
import { api } from '@/lib/api'
import { formatPrice } from '@/lib/utils'
import { calculateCartDelivery } from '@/lib/delivery'
import { getDeviceId } from '@/lib/deviceId'
import { getFbp, getFbc } from '@/lib/metaIds'
import { trackEvent, firePurchase } from '@/lib/metaPixel'
import { thankYouKey } from '@/lib/landingOrder'

const variantLabel = v => [v.option1, v.option2, v.option3].filter(Boolean).join(' / ')

function defaultVariant(product) {
  const list = product.variants || []
  return list.find(v => v.id === product.default_variant_id && v.stock > 0) || list.find(v => v.stock > 0) || list[0]
}

function parseCharges(raw) {
  try { return JSON.parse(raw || 'null') || {} } catch { return {} }
}

const field = 'w-full rounded-md border border-neutral-300 bg-white px-3 py-3 text-sm text-neutral-900 outline-none focus:border-[var(--lp)] focus:ring-1 focus:ring-[var(--lp)]'

export default function LandingCheckout({ page, props, preview }) {
  const offered = page.products.filter(e => e.product)
  const [picked, setPicked]   = useState({}) // product id → { qty, variantId }
  const [zones, setZones]     = useState([])
  const [zoneId, setZoneId]   = useState('')
  const [form, setForm]       = useState({ customer_name: '', address: '', customer_phone: '', customer_email: '' })
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon]   = useState(null)
  const [couponMsg, setCouponMsg] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const started = useRef(false)
  const navigate = useNavigate()

  // (Re)apply the pre-selected products whenever the offered list changes.
  const offeredKey = offered.map(e => `${e.product.id}:${e.preselect ? 1 : 0}:${e.default_qty}`).join()
  useEffect(() => {
    const initial = offered.filter(e => e.preselect)
    const chosen = initial.length ? initial : offered.slice(0, 1)
    setPicked(Object.fromEntries(chosen.map(e => [e.product.id, {
      qty: Math.max(1, Number(e.default_qty) || 1), variantId: defaultVariant(e.product)?.id,
    }])))
  }, [offeredKey])

  useEffect(() => {
    api.getShipping().then(d => {
      const z = Array.isArray(d.zones) ? d.zones : []
      setZones(z)
      setZoneId(prev => prev || z[0]?.id || '')
    }).catch(() => {})
  }, [])

  const lines = offered.filter(e => picked[e.product.id]).map(({ product }) => {
    const { qty, variantId } = picked[product.id]
    const variant = (product.variants || []).find(v => v.id === variantId)
    return {
      product_id: product.id, variant_id: variant?.id, quantity: qty,
      name: product.name, variantName: variant ? variantLabel(variant) : '',
      image: variant?.image_url || product.image_url,
      price: Number(variant?.price ?? product.price),
      delivery_charges: parseCharges(product.delivery_charges),
      free_delivery: Number(product.free_delivery) === 1,
    }
  })
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0)
  const zone = zones.find(z => z.id === zoneId) || zones[0]
  const { charge, freeByProduct } = calculateCartDelivery(lines, zone)
  const delivery = lines.length ? charge : 0
  const discount = coupon?.discount_amount || 0
  const total = Math.max(0, subtotal - discount) + delivery

  // A coupon is priced for one subtotal; drop it when the selection changes.
  useEffect(() => { setCoupon(null) }, [subtotal])

  function toggle(product) {
    setPicked(prev => {
      const next = { ...prev }
      if (next[product.id]) delete next[product.id]
      else next[product.id] = { qty: 1, variantId: defaultVariant(product)?.id }
      return next
    })
  }
  const update = (id, patch) => setPicked(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }))

  function onFirstFocus() {
    if (preview || started.current || !lines.length) return
    started.current = true
    trackEvent('InitiateCheckout', {
      customData: {
        currency: 'BDT', value: subtotal, content_type: 'product',
        content_ids: lines.map(l => String(l.product_id)),
        num_items: lines.reduce((n, l) => n + l.quantity, 0),
      },
    })
  }

  async function applyCoupon() {
    setCouponMsg('')
    try {
      const res = await api.validateCoupon({ code: couponInput.trim(), subtotal })
      if (res.valid) setCoupon({ code: couponInput.trim().toUpperCase(), discount_amount: res.discount_amount })
      else setCouponMsg(res.message || 'কুপন কোডটি সঠিক নয়')
    } catch (e) { setCouponMsg(e.message) }
  }

  async function submit(e) {
    e.preventDefault()
    if (preview) return
    if (!lines.length) { setError('অন্তত একটি প্রোডাক্ট সিলেক্ট করুন'); return }
    setLoading(true); setError('')
    try {
      const res = await api.createOrder({
        ...form,
        landing_page_id: page.id,
        delivery_zone: zone?.id,
        coupon_code: coupon?.code,
        device_id: getDeviceId(),
        fbp: getFbp(), fbc: getFbc(),
        event_source_url: window.location.href,
        items: lines.map(l => ({ product_id: l.product_id, variant_id: l.variant_id, quantity: l.quantity })),
      })
      firePurchase({ eventId: res.event_id, value: res.total, items: lines })
      sessionStorage.setItem(thankYouKey(page.slug), JSON.stringify({
        ...res,
        settings: page.settings,
        customer: { name: form.customer_name, phone: form.customer_phone, address: form.address },
        items: lines.map(({ name, variantName, image, price, quantity }) => ({ name, variantName, image, price, quantity })),
      }))
      navigate(`/lp/${encodeURIComponent(page.slug)}/thank-you`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!offered.length) {
    return <p className="rounded-lg border border-dashed border-neutral-300 p-8 text-center text-neutral-500">চেকআউটে কোনো প্রোডাক্ট যোগ করা হয়নি।</p>
  }

  const summary = (label, value, bold) => (
    <div className={`flex justify-between gap-3 border-b border-dashed border-neutral-200 py-2 ${bold ? 'font-bold' : ''}`}><span>{label}</span><span>{value}</span></div>
  )
  const fields = [
    ['customer_name', props.nameLabel || 'আপনার নাম *', 'text'], ['address', props.addressLabel || 'ঠিকানা *', 'text'], ['customer_phone', props.phoneLabel || 'ফোন নম্বর *', 'tel'],
    ...(props.showEmail ? [['customer_email', 'ইমেইল (ঐচ্ছিক)', 'email']] : []),
  ]

  // 'list' layout: one product per row inside a white panel, form and total in bordered cards.
  const list = props.layout === 'list'
  const accent = props.accent || '#f97316'
  const card = list ? 'rounded-md border border-neutral-200 bg-white p-4 shadow-sm md:p-5' : ''

  return (
    <form onSubmit={submit} onFocus={onFirstFocus} className={list ? 'mx-auto w-[95%] max-w-[1480px] bg-white px-4 py-8 text-sm md:px-10 md:py-12' : 'mx-auto max-w-[900px] text-sm'}>
      <h3 className={`mb-4 font-bold ${list ? 'text-2xl' : 'text-lg'}`}>{props.productsTitle}</h3>
      <div className={`grid grid-cols-1 gap-3 ${list ? '' : 'sm:grid-cols-2'}`}>
        {offered.map(({ product, badge }) => {
          const sel = picked[product.id]
          const variant = (product.variants || []).find(v => v.id === sel?.variantId)
          return (
            <div key={product.id} className={`relative min-w-0 rounded-md border p-3 text-neutral-900 ${list ? (sel ? 'border-[var(--ck)] bg-white' : 'border-neutral-200 bg-white') : sel ? 'border-[#f0743e] bg-orange-50' : 'border-neutral-200 bg-white'}`} style={list ? { '--ck': accent } : undefined}>
              {badge && <span className="absolute right-0 top-0 rounded-bl-md rounded-tr-md bg-[#f0743e] px-2 py-0.5 text-[11px] font-bold text-white">{badge}</span>}
              <label className="flex cursor-pointer items-center gap-3">
                <input type={list ? 'radio' : 'checkbox'} checked={!!sel} onChange={() => toggle(product)} className="h-4 w-4 shrink-0" style={{ accentColor: list ? accent : '#f0743e' }} />
                {product.image_url
                  ? <img src={product.image_url} alt="" className="h-14 w-14 shrink-0 rounded object-cover" />
                  : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded bg-neutral-100"><ImageIcon className="h-5 w-5 text-neutral-400" /></span>}
                <span className="min-w-0">
                  <span className="block font-medium">{product.name}</span>
                  <span className="text-neutral-600">{formatPrice(variant?.price ?? product.price)}</span>
                </span>
              </label>
              {sel && (
                <div className={list ? 'mt-3 flex flex-wrap items-center gap-2 sm:absolute sm:right-4 sm:top-1/2 sm:mt-0 sm:-translate-y-1/2' : 'mt-3 flex flex-wrap items-center gap-2'}>
                  {product.variants?.length > 0 && (
                    <select aria-label="ভ্যারিয়েন্ট" value={sel.variantId || ''} onChange={e => update(product.id, { variantId: Number(e.target.value) })}
                      className="min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-2 py-1.5">
                      {product.variants.map(v => <option key={v.id} value={v.id} disabled={v.stock <= 0}>{variantLabel(v)}{v.stock <= 0 ? ' (স্টক নেই)' : ''}</option>)}
                    </select>
                  )}
                  <div className="ml-auto flex items-center rounded-md border border-neutral-300 bg-white">
                    <button type="button" aria-label="কমান" className="p-2" onClick={() => update(product.id, { qty: Math.max(1, sel.qty - 1) })}><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-8 text-center font-semibold">{sel.qty}</span>
                    <button type="button" aria-label="বাড়ান" className="p-2" onClick={() => update(product.id, { qty: sel.qty + 1 })}><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className={`mt-6 grid grid-cols-1 gap-8 md:items-start ${list ? 'md:grid-cols-[1.7fr_1fr] md:gap-6' : 'md:grid-cols-[1.15fr_1fr]'}`}>
        <div className={`min-w-0 space-y-3 ${card}`}>
          <h3 className="text-lg font-bold">{props.formTitle}</h3>
          {fields.map(([name, label, type]) => (
            <label key={name} className="block">
              <span className="mb-1 block text-xs">{label}</span>
              <input className={field} type={type} required={name !== 'customer_email'} value={form[name]}
                onChange={e => setForm(prev => ({ ...prev, [name]: e.target.value }))} />
            </label>
          ))}

          <h3 className="pt-3 text-lg font-bold">{props.shippingTitle}</h3>
          {freeByProduct
            ? <p className="rounded-md border border-green-200 bg-green-50 p-3 font-semibold text-green-700">ফ্রি ডেলিভারি</p>
            : (
              <div className="divide-y divide-neutral-200 rounded-md border border-neutral-200 bg-white text-neutral-900">
                {zones.map(z => (
                  <label key={z.id} className="flex cursor-pointer items-center gap-2 p-3">
                    <input type="radio" name="zone" checked={zone?.id === z.id} onChange={() => setZoneId(z.id)} className="accent-[var(--lp)]" />
                    <span className="min-w-0 flex-1">{z.label}</span>
                    <span className="font-semibold">{formatPrice(calculateCartDelivery(lines, z).charge)}</span>
                  </label>
                ))}
              </div>
            )}
        </div>

        <div className={`min-w-0 ${card}`}>
          <h3 className="mb-2 text-lg font-bold">{props.summaryTitle}</h3>
          {summary('Product', 'Subtotal')}
          {lines.map(l => (
            <div key={l.product_id} className="flex items-center gap-3 border-b border-dashed border-neutral-200 py-2">
              {l.image && <img src={l.image} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />}
              <span className="min-w-0 flex-1">{l.name}{l.variantName && <span className="block text-xs text-neutral-500">{l.variantName}</span>}</span>
              <span className="shrink-0 text-neutral-500">× {l.quantity}</span>
              <span className="shrink-0">{formatPrice(l.price * l.quantity)}</span>
            </div>
          ))}
          {summary('Subtotal', formatPrice(subtotal))}
          {discount > 0 && summary(`কুপন (${coupon.code})`, `−${formatPrice(discount)}`)}
          {summary('Shipping', delivery ? formatPrice(delivery) : 'ফ্রি')}
          {summary('Total', formatPrice(total), true)}

          {props.showCoupon && (
            <div className="mt-3">
              <div className="flex gap-2">
                <input className={`${field} min-w-0 !py-2`} placeholder="কুপন কোড" value={couponInput} onChange={e => setCouponInput(e.target.value)} />
                <button type="button" onClick={applyCoupon} disabled={!couponInput.trim() || preview} className="shrink-0 rounded-md border border-neutral-300 bg-white px-4 font-semibold text-neutral-900 disabled:opacity-50">প্রয়োগ</button>
              </div>
              {couponMsg && <p className="mt-1 text-xs text-red-600">{couponMsg}</p>}
            </div>
          )}

          <div className="mt-5 rounded-md border border-neutral-200 bg-white p-3 text-neutral-900">
            <p className="font-semibold">{props.paymentTitle}</p>
            <p className="mt-2 rounded bg-neutral-100 p-2 text-xs text-neutral-600">{props.paymentText}</p>
          </div>

          {error && <p role="alert" className="mt-3 rounded-md bg-red-50 p-3 text-red-700">{error}</p>}

          <button type="submit" disabled={loading} style={list ? { backgroundColor: accent } : undefined} className="lp-shine mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-[var(--lp)] py-3.5 text-base font-bold text-white disabled:opacity-60">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{props.buttonLabel}</span><span>{formatPrice(total)}</span>
          </button>
        </div>
      </div>
    </form>
  )
}
