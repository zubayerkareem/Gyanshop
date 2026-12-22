import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Check, MapPin, Phone, User, Truck, PackageCheck, ClipboardCheck } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import WhatsAppButton from '@/components/WhatsAppButton'
import { thankYouKey } from '@/lib/landingOrder'
import { usePageMeta } from '@/lib/seo'


// Order details are handed over by the checkout through sessionStorage, so a
// refresh keeps the page; a direct visit without an order goes back to the page.
function readOrder(slug) {
  try { return JSON.parse(sessionStorage.getItem(thankYouKey(slug))) } catch { return null }
}

const STEPS = [
  { icon: ClipboardCheck, label: 'অর্ডার গ্রহণ' },
  { icon: Phone,          label: 'ফোনে নিশ্চিতকরণ' },
  { icon: Truck,          label: 'কুরিয়ারে পাঠানো' },
  { icon: PackageCheck,   label: 'হাতে পেয়ে পেমেন্ট' },
]

export default function LandingThankYou() {
  const { slug } = useParams()
  const order = readOrder(slug)

  useEffect(() => { window.scrollTo(0, 0) }, [])
  usePageMeta({ title: 'অর্ডার সম্পন্ন হয়েছে', noindex: true })

  if (!order) return <Navigate to={`/lp/${encodeURIComponent(slug)}`} replace />

  const { settings, customer, items } = order
  const row = (label, value, bold) => (
    <div className={`flex justify-between gap-3 py-1.5 ${bold ? 'border-t border-neutral-200 pt-3 text-base font-bold' : 'text-neutral-600'}`}>
      <span>{label}</span><span>{value}</span>
    </div>
  )

  return (
    <div className="min-h-screen bg-neutral-50 pb-16 text-neutral-900" style={{ '--lp': settings.primary || '#e46e8b' }}>
      <header className="bg-[var(--lp)] px-4 pb-24 pt-12 text-center text-white">
        <span className="lp-pop mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white text-[var(--lp)]">
          <Check className="h-11 w-11" strokeWidth={3} />
        </span>
        <h1 className="mt-5 text-3xl font-bold sm:text-4xl">{settings.thankYouTitle || 'ধন্যবাদ! আপনার অর্ডার সম্পন্ন হয়েছে'}</h1>
        <p className="mx-auto mt-3 max-w-lg whitespace-pre-line text-white/90">
          {settings.thankYouText || 'অর্ডার নিশ্চিত করতে আমরা শীঘ্রই আপনাকে ফোন করব। অনুগ্রহ করে ফোনটি চালু রাখুন।'}
        </p>
      </header>

      <main className="mx-auto -mt-14 max-w-2xl space-y-4 px-4">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-neutral-200 pb-4">
            <div>
              <p className="text-xs text-neutral-500">অর্ডার নম্বর</p>
              <p className="text-2xl font-bold text-[var(--lp)]">#{order.order_id}</p>
            </div>
            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">ক্যাশ অন ডেলিভারি</span>
          </div>

          <ul className="divide-y divide-neutral-100">
            {items.map((item, i) => (
              <li key={i} className="flex items-center gap-3 py-3 text-sm">
                {item.image && <img src={item.image} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{item.name}</span>
                  <span className="text-xs text-neutral-500">{item.variantName && `${item.variantName} · `}× {item.quantity}</span>
                </span>
                <span className="shrink-0 font-semibold">{formatPrice(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-dashed border-neutral-200 pt-3 text-sm">
            {row('সাবটোটাল', formatPrice(order.subtotal))}
            {order.discount_amount > 0 && row('কুপন ছাড়', `−${formatPrice(order.discount_amount)}`)}
            {row('ডেলিভারি চার্জ', order.delivery_charge ? formatPrice(order.delivery_charge) : 'ফ্রি')}
            {row('মোট দিতে হবে', formatPrice(order.total), true)}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 text-sm shadow-sm">
          <h2 className="mb-3 font-bold">ডেলিভারি তথ্য</h2>
          <div className="space-y-2 text-neutral-700">
            <p className="flex gap-2"><User className="h-4 w-4 shrink-0 text-[var(--lp)]" />{customer.name}</p>
            <p className="flex gap-2"><Phone className="h-4 w-4 shrink-0 text-[var(--lp)]" />{customer.phone}</p>
            <p className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 text-[var(--lp)]" /><span className="min-w-0 break-words">{customer.address}</span></p>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-bold">এরপর কী হবে</h2>
          <ol className="grid grid-cols-4 gap-2 text-center">
            {STEPS.map(({ icon: Icon, label }, i) => (
              <li key={label}>
                <span className={`mx-auto flex h-11 w-11 items-center justify-center rounded-full ${i === 0 ? 'bg-[var(--lp)] text-white' : 'bg-neutral-100 text-neutral-500'}`}><Icon className="h-5 w-5" /></span>
                <span className="mt-2 block text-[11px] leading-tight sm:text-xs">{label}</span>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-wrap justify-center gap-3 pt-2 text-sm font-semibold">
          <Link to="/track-order" className="rounded-full bg-[var(--lp)] px-6 py-3 text-white">অর্ডার ট্র্যাক করুন</Link>
          <Link to="/shop" className="rounded-full border border-neutral-300 bg-white px-6 py-3">আরও পণ্য দেখুন</Link>
        </div>
      </main>

      {settings.whatsapp && <WhatsAppButton onLanding />}
    </div>
  )
}
