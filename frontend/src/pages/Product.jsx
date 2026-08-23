import { useEffect, useState, useRef, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { useCart } from '@/context/CartContext'
import { useWishlist } from '@/context/WishlistContext'
import { formatPrice } from '@/lib/utils'
import {
  Loader2, ShoppingBag, Star, ChevronDown, ChevronUp,
  ChevronLeft, ChevronRight, Truck, RefreshCw, ShieldCheck,
  Headphones, Check, ArrowRight, X, ZoomIn, Zap, Heart,
} from 'lucide-react'

// ── Static placeholders ───────────────────────────────────
const TRUST = [
  { icon: Truck,       label: '১-৫ দিনে ডেলিভারি'  },
  { icon: ShieldCheck, label: '১০০% অরিজিনাল'        },
  { icon: RefreshCw,   label: '৭ দিনে রিটার্ন'      },
  { icon: Headphones,  label: '২৪/৭ সাপোর্ট'        },
]

const FEATURES = [
  { label: 'প্রিমিয়াম কাপড়' },
  { label: 'ফেড-প্রুফ রং'    },
  { label: 'নিখুঁত সেলাই'   },
  { label: 'পরিবেশবান্ধব'    },
  { label: 'দ্রুত শিপমেন্ট' },
]

const WHY_US = [
  'সরাসরি কারখানা থেকে — মধ্যস্থতাকারী নেই, তাই দাম কম',
  'প্রতিটি পণ্য শিপমেন্টের আগে কোয়ালিটি চেক করা হয়',
  'ক্যাশ অন ডেলিভারি — পণ্য দেখে তারপর পেমেন্ট',
  '৭ দিনের রিটার্ন গ্যারান্টি, কোনো প্রশ্ন নেই',
  'সাইজ ভুল হলে বিনামূল্যে এক্সচেঞ্জ করে দেওয়া হয়',
]

const REVIEWS = [
  { name: 'রাহেলা বেগম',    location: 'ঢাকা',      rating: 5, ago: '২ দিন আগে',    text: 'অসাধারণ মানের পণ্য! কাপড়ের কোয়ালিটি এবং ডেলিভারি দুটোই চমৎকার। বারবার কিনতে চাই।' },
  { name: 'মো. করিম',       location: 'চট্টগ্রাম', rating: 5, ago: '১ সপ্তাহ আগে', text: 'দাম অনুযায়ী মান অনেক ভালো। রং এখনো একদম ঠিক আছে। পরিবারের সবাই পছন্দ করেছে।' },
  { name: 'সুমাইয়া আক্তার', location: 'সিলেট',     rating: 4, ago: '২ সপ্তাহ আগে', text: 'খুব ভালো পণ্য। ডেলিভারি দ্রুত ছিলো। কাপড়ের কোয়ালিটি প্রত্যাশার চেয়ে ভালো।' },
  { name: 'তানভীর আহমেদ',   location: 'রাজশাহী',   rating: 5, ago: '৩ সপ্তাহ আগে', text: 'অনলাইনে অনেক জায়গা থেকে কিনেছি, কিন্তু এই শপের মান সবচেয়ে ভালো। আবারো কিনবো।' },
  { name: 'নাফিসা ইসলাম',   location: 'খুলনা',     rating: 5, ago: '১ মাস আগে',    text: 'গিফট হিসেবে নিয়েছিলাম। যাকে দিয়েছি সে অনেক খুশি। প্যাকেজিংও সুন্দর ছিলো।' },
  { name: 'আরিফুল হক',      location: 'বরিশাল',    rating: 5, ago: '১ মাস আগে',    text: 'সত্যিকারের মানসম্পন্ন পণ্য। দাম দিয়ে পুরো মূল্য পাওয়া গেছে। আবার অর্ডার দিয়েছি।' },
]

const FAQS = [
  { q: 'ডেলিভারি কতদিনে পাবো?',        a: 'ঢাকায় ১-২ দিন, ঢাকার বাইরে ৩-৫ কার্যদিবসে ডেলিভারি পৌঁছায়।' },
  { q: 'ক্যাশ অন ডেলিভারি আছে কি?',    a: 'হ্যাঁ! সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা পাওয়া যায়।' },
  { q: 'পণ্য ফেরত দেওয়া কি সম্ভব?',   a: 'পণ্য পাওয়ার ৭ দিনের মধ্যে যেকোনো সমস্যায় রিটার্ন বা এক্সচেঞ্জ করা যাবে।' },
  { q: 'সাইজ সঠিক না হলে?',             a: 'সাইজ ভুল হলে বিনামূল্যে এক্সচেঞ্জ করে দেওয়া হবে — কোনো ঝামেলা নেই।' },
  { q: 'কতদিন টেকসই থাকবে?',           a: 'সঠিক যত্নে কমপক্ষে ২-৩ বছর ভালো থাকে। ফেড-প্রুফ ও এন্টি-শ্রিংক ফ্যাব্রিক।' },
]

// ── USP icon map ─────────────────────────────────────────
const USP_ICON_MAP = {
  truck:      Truck,
  shield:     ShieldCheck,
  refresh:    RefreshCw,
  zap:        Zap,
  check:      Check,
  star:       Star,
  headphones: Headphones,
  arrow:      ArrowRight,
}

// ── Product Gallery ───────────────────────────────────────
function ProductGallery({ images, productName, focusImage }) {
  const [active, setActive]     = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const sliderRef = useRef(null)

  useEffect(() => {
    if (!focusImage) return
    const idx = images.indexOf(focusImage)
    if (idx >= 0) setActive(idx)
  }, [focusImage, images])

  useEffect(() => {
    if (!lightbox) return
    function onKey(e) {
      if (e.key === 'ArrowLeft')  setActive(a => (a - 1 + images.length) % images.length)
      if (e.key === 'ArrowRight') setActive(a => (a + 1) % images.length)
      if (e.key === 'Escape')     setLightbox(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, images.length])

  function goTo(i) {
    setActive(i)
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: i * sliderRef.current.clientWidth, behavior: 'smooth' })
    }
  }

  function handleScroll() {
    if (!sliderRef.current) return
    setActive(Math.round(sliderRef.current.scrollLeft / sliderRef.current.clientWidth))
  }

  if (images.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-xl border border-border bg-muted">
        <ShoppingBag className="h-20 w-20 text-muted-foreground/20" />
      </div>
    )
  }

  return (
    <>
      {/* ── Mobile: scroll-snap slider ──── */}
      <div className="lg:hidden">
        <div
          ref={sliderRef}
          onScroll={handleScroll}
          className="no-scrollbar flex overflow-x-auto rounded-xl"
          style={{ scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch' }}
        >
          {images.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setLightbox(true)}
              className="aspect-square w-full shrink-0 overflow-hidden bg-muted"
              style={{ scrollSnapAlign: 'start' }}
            >
              <img src={img} alt={`${productName} ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
        {images.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5">
            {images.map((_, i) => (
              <button key={i} onClick={() => goTo(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === active ? 'w-5 bg-primary' : 'w-1.5 bg-border'}`} />
            ))}
          </div>
        )}
      </div>

      {/* ── Desktop: vertical thumbs + main ── */}
      <div className="hidden lg:flex gap-3">
        {images.length > 1 && (
          <div className="flex w-[72px] shrink-0 flex-col gap-2 overflow-y-auto no-scrollbar" style={{ maxHeight: 480 }}>
            {images.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                className={`aspect-square w-full shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                  active === i
                    ? 'border-primary ring-2 ring-primary/20'
                    : 'border-border opacity-55 hover:opacity-100 hover:border-primary/50'
                }`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div
          className="group relative flex-1 cursor-zoom-in overflow-hidden rounded-xl border border-border bg-muted"
          style={{ aspectRatio: '1/1' }}
          onClick={() => setLightbox(true)}
        >
          <img
            key={active}
            src={images[active]}
            alt={productName}
            className="h-full w-full object-cover"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={e => { e.stopPropagation(); setActive(a => Math.max(0, a - 1)) }}
                disabled={active === 0}
                className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background/90 shadow-sm transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={e => { e.stopPropagation(); setActive(a => Math.min(images.length - 1, a + 1)) }}
                disabled={active === images.length - 1}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background/90 shadow-sm transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-0"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}

          <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
            {images.length > 1 && (
              <span className="rounded-full bg-black/50 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                {active + 1}/{images.length}
              </span>
            )}
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
              <ZoomIn className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>

      {/* ── Lightbox ───────────────────────── */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            onClick={() => setLightbox(false)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            className="relative flex w-full max-w-5xl items-center justify-center px-14"
            onClick={e => e.stopPropagation()}
          >
            <img
              src={images[active]}
              alt={productName}
              className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain shadow-2xl"
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActive(a => (a - 1 + images.length) % images.length)}
                  className="absolute left-0 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActive(a => (a + 1) % images.length)}
                  className="absolute right-0 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar px-4" onClick={e => e.stopPropagation()}>
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActive(i)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded border-2 transition-all ${
                    i === active ? 'border-white scale-110' : 'border-white/25 opacity-55 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}

// ── Sub-components ────────────────────────────────────────
function Stars({ n = 5 }) {
  return (
    <div className="flex">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`h-3.5 w-3.5 ${i <= n ? 'fill-amber-400 text-amber-400' : 'fill-border text-border'}`} />
      ))}
    </div>
  )
}

function FAQ({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border last:border-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center justify-between py-4 text-left text-sm font-medium text-foreground hover:text-primary transition-colors focus-visible:outline-none"
      >
        {q}
        {open
          ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
          : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        }
      </button>
      {open && <p className="pb-4 text-sm text-muted-foreground leading-relaxed">{a}</p>}
    </div>
  )
}

// ── Image review slider (portrait screenshots) ───────────
function ImageReviewSlider({ images }) {
  const [idx, setIdx]   = useState(0)
  const timer           = useRef(null)
  const perView         = typeof window !== 'undefined' && window.innerWidth < 640 ? 1 : 3
  const max             = Math.max(0, images.length - perView)

  const go = useCallback((dir) => {
    setIdx(i => Math.max(0, Math.min(max, i + dir)))
    clearInterval(timer.current)
    timer.current = setInterval(() => setIdx(i => i >= max ? 0 : i + 1), 3500)
  }, [max])

  useEffect(() => {
    timer.current = setInterval(() => setIdx(i => i >= max ? 0 : i + 1), 3500)
    return () => clearInterval(timer.current)
  }, [max])

  return (
    <div className="relative px-8">
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(-${idx * (100 / perView)}%)` }}
        >
          {images.map((url, i) => (
            <div key={i} className="shrink-0 px-2" style={{ width: `${100 / perView}%` }}>
              <div className="overflow-hidden rounded-2xl border border-border shadow-sm" style={{ aspectRatio: '9/16' }}>
                <img src={url} alt={`রিভিউ ${i + 1}`} className="h-full w-full object-cover object-top" />
              </div>
            </div>
          ))}
        </div>
      </div>
      {max > 0 && (<>
        <button onClick={() => go(-1)} disabled={idx === 0}
          className="absolute left-0 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background shadow-sm hover:border-primary hover:text-primary transition-colors disabled:opacity-30 focus-visible:outline-none">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button onClick={() => go(1)} disabled={idx >= max}
          className="absolute right-0 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background shadow-sm hover:border-primary hover:text-primary transition-colors disabled:opacity-30 focus-visible:outline-none">
          <ChevronRight className="h-4 w-4" />
        </button>
      </>)}
      {/* Dots */}
      <div className="mt-5 flex justify-center gap-1.5">
        {Array.from({ length: max + 1 }).map((_, i) => (
          <button key={i} onClick={() => setIdx(i)}
            className={`h-1.5 rounded-full transition-all focus-visible:outline-none ${i === idx ? 'w-5 bg-primary' : 'w-1.5 bg-border'}`} />
        ))}
      </div>
    </div>
  )
}

// ── Text review slider ────────────────────────────────────
function ReviewSlider() {
  const [idx, setIdx] = useState(0)
  const timer = useRef(null)
  const perView = typeof window !== 'undefined' && window.innerWidth < 640 ? 1 : 3
  const max = Math.max(0, REVIEWS.length - perView)

  const go = useCallback((dir) => {
    setIdx(i => Math.max(0, Math.min(max, i + dir)))
    clearInterval(timer.current)
    timer.current = setInterval(() => setIdx(i => i >= max ? 0 : i + 1), 4500)
  }, [max])

  useEffect(() => {
    timer.current = setInterval(() => setIdx(i => i >= max ? 0 : i + 1), 4500)
    return () => clearInterval(timer.current)
  }, [max])

  return (
    <div className="relative">
      {/* Aggregate */}
      <div className="mb-6 flex flex-col items-center gap-1 text-center">
        <div className="flex items-center gap-1.5">
          <Stars n={5} />
          <span className="text-sm font-bold text-foreground">৫.০</span>
        </div>
        <p className="text-xs text-muted-foreground">{REVIEWS.length * 48}+ যাচাইকৃত ক্রেতার রিভিউ</p>
      </div>

      <div className="relative px-8">
        <div className="overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-in-out"
            style={{ transform: `translateX(-${idx * (100 / perView)}%)` }}
          >
            {REVIEWS.map((r, i) => (
              <div key={i} className="shrink-0 px-2" style={{ width: `${100 / perView}%` }}>
                <div className="flex h-full flex-col gap-3 rounded-xl border border-border bg-background p-5">
                  <Stars n={r.rating} />
                  <p className="flex-1 text-sm text-muted-foreground leading-relaxed">"{r.text}"</p>
                  <div className="flex items-center gap-2.5 border-t border-border pt-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {r.name[0]}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">{r.name}</p>
                      <p className="text-[10px] text-muted-foreground">{r.location} · {r.ago}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={() => go(-1)} disabled={idx === 0}
          className="absolute left-0 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background shadow-sm hover:border-primary hover:text-primary transition-colors disabled:opacity-30 focus-visible:outline-none"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={() => go(1)} disabled={idx >= max}
          className="absolute right-0 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background shadow-sm hover:border-primary hover:text-primary transition-colors disabled:opacity-30 focus-visible:outline-none"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Dots */}
      <div className="mt-5 flex justify-center gap-1.5">
        {Array.from({ length: max + 1 }).map((_, i) => (
          <button
            key={i}
            onClick={() => setIdx(i)}
            className={`h-1.5 rounded-full transition-all focus-visible:outline-none ${i === idx ? 'w-5 bg-primary' : 'w-1.5 bg-border'}`}
          />
        ))}
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────
export default function Product() {
  const { id }      = useParams()
  const navigate    = useNavigate()
  const { addItem } = useCart()
  const { isInWishlist, toggleItem } = useWishlist()

  const [product, setProduct]     = useState(null)
  const [allProducts, setAllProducts] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]       = useState(null)
  const [qty, setQty]             = useState(1)
  const [added, setAdded]         = useState(false)
  const [showMore, setShowMore]   = useState(false)
  const [videoPlaying, setVideoPlaying] = useState(false)
  const [selectedOptions, setSelectedOptions] = useState({})

  useEffect(() => {
    setLoading(true); setShowMore(false); setVideoPlaying(false); setSelectedOptions({})
    Promise.all([api.getProduct(id), api.getProducts()])
      .then(([p, all]) => { setProduct(p); setAllProducts(all) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  function handleAdd() {
    if (needsSelection) return
    addItem(product, qty, selectedVariant); setAdded(true)
    setTimeout(() => setAdded(false), 2200)
  }
  function handleBuy() {
    if (needsSelection) return
    addItem(product, qty, selectedVariant); navigate('/checkout')
  }

  if (loading) return (
    <div className="flex justify-center py-32">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  )
  if (error || !product) return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center text-sm text-muted-foreground">
      {error || 'পণ্য পাওয়া যায়নি।'}
    </div>
  )

  let options = []
  try { options = JSON.parse(product.options || '[]') } catch {}
  const variants     = product.variants || []
  const hasOptions   = options.length > 0
  const allSelected  = hasOptions && options.every(opt => selectedOptions[opt.name])
  const selectedVariant = allSelected
    ? variants.find(v => options.every((opt, idx) => v[`option${idx + 1}`] === selectedOptions[opt.name]))
    : null
  const needsSelection = hasOptions && !selectedVariant

  const displayPrice = selectedVariant ? selectedVariant.price : product.price
  const displayStock = selectedVariant ? selectedVariant.stock : product.stock
  const inStock = displayStock > 0
  const wished  = isInWishlist(product.id)
  let galleryExtras = []
  try { galleryExtras = JSON.parse(product.gallery_images || '[]') } catch {}
  const images = [...(product.image_url ? [product.image_url] : []), ...galleryExtras].filter(Boolean)

  // Cross-sells: use admin-selected IDs, else fallback to first 2 other products
  const csIds      = product.cross_sell_ids ? product.cross_sell_ids.split(',').map(Number).filter(Boolean) : []
  const crossSells = csIds.length > 0
    ? allProducts.filter(p => csIds.includes(Number(p.id))).slice(0, 2)
    : allProducts.filter(p => Number(p.id) !== Number(product.id)).slice(0, 2)
  let usps = []
  try { usps = JSON.parse(product.usp || '[]') } catch {}

  const desc      = product.description || ''
  const shortDesc = desc.length > 160 ? desc.slice(0, 160) + '…' : desc
  const videoUrl  = product.video_url || null

  function getEmbedUrl(url) {
    if (!url) return null
    const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/)
    if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&rel=0`
    const ytShort = url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/)
    if (ytShort) return `https://www.youtube.com/embed/${ytShort[1]}?autoplay=1&rel=0`
    return url // direct video file
  }
  const embedUrl  = getEmbedUrl(videoUrl)
  const isYoutube = embedUrl && embedUrl.includes('youtube.com/embed')
  const ytId      = isYoutube ? (embedUrl.match(/embed\/([^?]+)/)?.[1] ?? null) : null

  return (
    <div className="pb-24 sm:pb-0">

      {/* Breadcrumb */}
      <div className="mx-auto max-w-5xl px-4">
        <nav className="flex items-center gap-1.5 py-3 text-[11px] text-muted-foreground">
          <Link to="/" className="hover:text-primary transition-colors">হোম</Link>
          <span>/</span>
          <span className="line-clamp-1 text-foreground">{product.name}</span>
        </nav>
      </div>

      {/* ═══════════════════════════════════════
          SECTION 1 — HERO (the conversion engine)
          ═══════════════════════════════════════ */}
      <section className="mx-auto max-w-5xl px-4 pb-14">
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr] lg:gap-12">

          {/* ── Gallery ── */}
          <div className="lg:sticky lg:top-20 lg:self-start">
            <ProductGallery images={images} productName={product.name} focusImage={selectedVariant?.image_url} />
          </div>

          {/* ── Info panel ── */}
          <div className="flex flex-col gap-4">

            {/* Rating + stock */}
            <div className="flex items-center justify-between">
              <button className="flex items-center gap-1.5 group">
                <Stars n={5} />
                <span className="text-xs text-muted-foreground underline-offset-2 group-hover:underline">{REVIEWS.length * 48} রিভিউ</span>
              </button>
              {inStock
                ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-600 bg-green-50 border border-green-200 rounded-full px-2.5 py-0.5"><Check className="h-3 w-3" />স্টকে আছে</span>
                : <span className="text-[11px] font-semibold text-destructive bg-destructive/10 rounded-full px-2.5 py-0.5">স্টক শেষ</span>
              }
            </div>

            {/* Title */}
            <h1 className="text-xl font-black leading-snug text-foreground sm:text-2xl">{product.name}</h1>

            {/* Price */}
            <div className="flex items-center gap-3">
              {hasOptions && !selectedVariant && (
                <span className="text-sm font-semibold text-muted-foreground">থেকে</span>
              )}
              <span className="text-3xl font-black text-primary">{formatPrice(displayPrice)}</span>
              <span className="text-sm text-muted-foreground line-through">{formatPrice(Math.round(displayPrice * 1.25))}</span>
              <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-white">২৫% সাশ্রয়</span>
            </div>

            {/* Variant options */}
            {hasOptions && (
              <div className="flex flex-col gap-3">
                {options.map(opt => (
                  <div key={opt.name} className="space-y-1.5">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{opt.name}</span>
                    <div className="flex flex-wrap gap-2">
                      {opt.values.map(val => {
                        const active = selectedOptions[opt.name] === val
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSelectedOptions(prev => ({ ...prev, [opt.name]: val }))}
                            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none ${
                              active
                                ? 'border-primary bg-primary text-white'
                                : 'border-border text-foreground hover:border-primary hover:text-primary'
                            }`}
                          >
                            {val}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
                {needsSelection && (
                  <p className="text-xs font-medium text-destructive">অর্ডার করার আগে একটি অপশন বাছাই করুন</p>
                )}
              </div>
            )}

            {/* Short desc */}
            {desc && (
              <div className="text-sm text-muted-foreground leading-relaxed">
                {showMore ? desc : shortDesc}
                {desc.length > 120 && (
                  <button onClick={() => setShowMore(s => !s)} className="ml-1 text-primary font-medium hover:underline focus-visible:outline-none">
                    {showMore ? 'কম দেখুন' : 'আরো দেখুন'}
                  </button>
                )}
              </div>
            )}

            {/* Key benefits */}
            <ul className="space-y-2">
              {['উন্নত মানের প্রিমিয়াম কাপড়, দীর্ঘস্থায়ী রং', 'ক্যাশ অন ডেলিভারি — পণ্য দেখে তারপর পেমেন্ট', '৭ দিনের ঝামেলামুক্ত রিটার্ন গ্যারান্টি'].map(b => (
                <li key={b} className="flex items-start gap-2 text-sm text-foreground">
                  <Check className="h-4 w-4 mt-0.5 shrink-0 text-primary" />{b}
                </li>
              ))}
            </ul>

            {/* Qty */}
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">পরিমাণ</span>
              <div className="flex items-center overflow-hidden rounded-md border border-border">
                <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-3.5 py-2 text-base leading-none hover:bg-muted transition-colors focus-visible:outline-none">−</button>
                <span className="min-w-[2.5rem] border-x border-border text-center text-sm font-bold py-2">{qty}</span>
                <button onClick={() => setQty(q => Math.min(displayStock || 99, q + 1))} className="px-3.5 py-2 text-base leading-none hover:bg-muted transition-colors focus-visible:outline-none">+</button>
              </div>
            </div>

            {/* Wishlist */}
            <button
              type="button"
              onClick={() => toggleItem(product)}
              className="flex items-center justify-center gap-2 rounded-2xl border border-border py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Heart className={`h-4 w-4 ${wished ? 'fill-red-500 text-red-500' : ''}`} />
              {wished ? 'পছন্দের তালিকায় আছে' : 'পছন্দের তালিকায় যোগ করুন'}
            </button>

            {/* CTAs */}
            <div className="flex flex-col gap-2.5">
              {/* Primary order CTA */}
              <div className="relative w-full">
                <span className="pointer-events-none absolute inset-0 rounded-2xl bg-primary" style={{ animation: 'pulse-ring 2s cubic-bezier(0.4,0,0.6,1) infinite' }} />
                <button
                  onClick={handleBuy} disabled={!inStock || needsSelection}
                  className="btn-order-3d relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-red-500 to-primary py-0 text-white disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent" style={{ animation: 'shimmer 2.8s ease-in-out infinite' }} />
                  <span className="relative flex flex-col items-center gap-0 py-4">
                    <span className="flex items-center gap-2 text-[16px] font-black tracking-wide">
                      <Zap className="h-5 w-5 fill-white" />
                      এখনই অর্ডার করুন
                    </span>
                    <span className="text-[11px] font-medium text-white/75">ক্যাশ অন ডেলিভারি &nbsp;•&nbsp; ৭ দিনের রিটার্ন</span>
                  </span>
                </button>
              </div>

              {/* Secondary cart CTA */}
              <button
                onClick={handleAdd} disabled={!inStock || needsSelection}
                className="w-full rounded-2xl border-2 border-primary py-3.5 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-white disabled:opacity-40 focus-visible:outline-none"
              >
                {added ? 'কার্টে যোগ হয়েছে ✓' : 'কার্টে যোগ করুন'}
              </button>

              {/* Social CTAs */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <a
                  href={`https://m.me/?text=${encodeURIComponent(`আমি এই পণ্যটি অর্ডার করতে চাই: ${product.name} — ${formatPrice(product.price)}`)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-2xl px-3 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-none"
                  style={{ background: '#0084ff' }}
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.951 1.458 5.579 3.75 7.321V22l3.405-1.869C10.024 20.372 11 20.5 12 20.5c5.523 0 10-4.145 10-9.257S17.523 2 12 2zm1.05 12.47l-2.56-2.73-4.99 2.73 5.49-5.83 2.62 2.73 4.93-2.73-5.49 5.83z"/>
                  </svg>
                  মেসেঞ্জারে অর্ডার করুন
                </a>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`আমি এই পণ্যটি অর্ডার করতে চাই: ${product.name} — ${formatPrice(product.price)}`)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-2xl px-3 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-none"
                  style={{ background: '#16a34a' }}
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  হোয়াটসঅ্যাপে অর্ডার করুন
                </a>
              </div>
            </div>

            {/* Urgency */}
            {inStock && displayStock <= 20 && (
              <p className="text-center text-xs font-semibold text-destructive animate-pulse">
                মাত্র {displayStock} টি বাকি — দ্রুত অর্ডার করুন!
              </p>
            )}

            {/* Trust strip */}
            <div className="grid grid-cols-4 divide-x divide-border rounded-xl border border-border">
              {TRUST.map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-1.5 p-3 text-center">
                  <Icon className="h-4 w-4 text-primary" />
                  <p className="text-[9px] font-medium text-muted-foreground leading-tight">{label}</p>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTION 2a — SHORT DESCRIPTION (quote)
          ═══════════════════════════════════════ */}
      {product.short_description && (
        <section className="border-b border-border bg-primary/[0.03] py-10">
          <div className="mx-auto max-w-3xl px-6">
            <blockquote className="relative">
              {/* Opening quote mark */}
              <span className="pointer-events-none absolute -top-2 -left-2 select-none font-serif text-[72px] leading-none text-primary/15">&ldquo;</span>
              <p className="relative z-10 text-lg font-semibold italic leading-relaxed text-foreground sm:text-xl">
                {product.short_description}
              </p>
              {/* Accent line */}
              <div className="mt-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="h-2 w-2 rounded-full bg-primary" />
                <span className="h-px flex-1 bg-border" />
              </div>
            </blockquote>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════
          SECTION 2b — USP ICON LIST
          ═══════════════════════════════════════ */}
      {usps.length > 0 && (
        <section className="border-b border-border py-10">
          <div className="mx-auto max-w-5xl px-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {usps.map((item, i) => {
                const Icon = USP_ICON_MAP[item.icon] || Check
                return (
                  <div key={i} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-4 shadow-sm">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <p className="text-sm font-semibold leading-snug text-foreground">{item.text}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════
          SECTION 2c — LONG DESCRIPTION
          ═══════════════════════════════════════ */}
      {product.long_description && (
        <section className="border-b border-border py-12">
          <div className="mx-auto max-w-3xl px-4">
            <h2 className="mb-6 flex items-center gap-2.5 text-lg font-black text-foreground">
              <span className="inline-block h-5 w-1 rounded-full bg-primary" />
              বিস্তারিত বিবরণ
            </h2>
            <div
              className="text-sm leading-loose text-foreground/80 [&_p]:mb-4 [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-foreground [&_h3]:mb-1.5 [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-foreground [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1.5 [&_strong]:font-semibold [&_em]:italic [&_a]:text-primary [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: product.long_description.replace(/\n{2,}/g, '</p><p>').replace(/\n/g, '<br/>') }}
            />
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════
          SECTION 2b — PRODUCT VIDEO
          ═══════════════════════════════════════ */}
      {embedUrl && (
        <section className="border-y border-border py-14">
          <div className="mx-auto max-w-5xl px-4">

            {/* Section heading */}
            <div className="mb-8 flex flex-col items-center gap-2 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                পণ্যের ভিডিও
              </span>
              <h2 className="text-xl font-black text-foreground">নিজেই দেখুন, তারপর সিদ্ধান্ত নিন</h2>
              <p className="text-sm text-muted-foreground max-w-sm">পণ্যটি বাস্তবে কেমন — ভিডিওতে দেখুন এবং নিশ্চিত হয়ে অর্ডার করুন</p>
            </div>

            {/* Video player */}
            <div className="mx-auto max-w-3xl">
              <div
                className="relative overflow-hidden rounded-2xl bg-zinc-900 shadow-2xl"
                style={{ aspectRatio: '16/9' }}
              >
                {videoPlaying ? (
                  /* Iframe only after user clicks play */
                  isYoutube ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`}
                      title="Product video"
                      className="h-full w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video src={embedUrl} controls autoPlay className="h-full w-full object-cover" />
                  )
                ) : (
                  /* Thumbnail + play overlay */
                  <button
                    type="button"
                    onClick={() => setVideoPlaying(true)}
                    className="group relative h-full w-full"
                    aria-label="ভিডিও চালান"
                  >
                    {/* Thumbnail */}
                    {ytId ? (
                      <img
                        src={`https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`}
                        alt="ভিডিও থাম্বনেইল"
                        className="h-full w-full object-cover"
                        onError={e => { e.currentTarget.src = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` }}
                      />
                    ) : (
                      <div className="h-full w-full bg-zinc-800" />
                    )}

                    {/* Gradient overlay */}
                    <div className="absolute inset-0 bg-black/25 transition-colors duration-300 group-hover:bg-black/15" />

                    {/* Play button */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-white shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-transform duration-200 group-hover:scale-110 group-active:scale-95">
                        {/* CSS triangle play icon — no icon import needed */}
                        <div
                          className="ml-1.5"
                          style={{ width: 0, height: 0, borderTop: '12px solid transparent', borderBottom: '12px solid transparent', borderLeft: '20px solid #ef4444' }}
                        />
                      </div>
                    </div>

                    {/* YouTube badge bottom-right */}
                    {isYoutube && (
                      <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 backdrop-blur-sm">
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="#ff0000">
                          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                        </svg>
                        <span className="text-[11px] font-semibold text-white">YouTube</span>
                      </div>
                    )}
                  </button>
                )}
              </div>

              {/* CTA */}
              <div className="relative mt-7 w-full">
                {/* Pulse ring behind button */}
                <span
                  className="pointer-events-none absolute inset-0 rounded-2xl bg-primary"
                  style={{ animation: 'pulse-ring 2s cubic-bezier(0.4,0,0.6,1) infinite' }}
                />

                <button
                  onClick={handleBuy}
                  disabled={!inStock || needsSelection}
                  className="btn-order-3d relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-red-500 to-primary py-0 text-white disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                >
                  {/* Shimmer sweep */}
                  <span
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    style={{ animation: 'shimmer 2.8s ease-in-out infinite' }}
                  />

                  {/* Button content */}
                  <span className="relative flex flex-col items-center gap-0 py-4">
                    <span className="flex items-center gap-2 text-[16px] font-black tracking-wide">
                      <Zap className="h-5 w-5 fill-white" />
                      এখনই অর্ডার করুন
                    </span>
                    <span className="text-[11px] font-medium text-white/75">
                      ক্যাশ অন ডেলিভারি &nbsp;•&nbsp; ৭ দিনের রিটার্ন গ্যারান্টি
                    </span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════
          SECTION 3 — REVIEWS
          ═══════════════════════════════════════ */}
      {(() => {
        let reviewImgs = []
        try { reviewImgs = JSON.parse(product.review_images || '[]') } catch {}
        const isImageType = product.review_type === 'image' && reviewImgs.length > 0
        return (
          <section className="py-14">
            <div className="mx-auto max-w-5xl px-4">
              <div className="mb-8 text-center">
                <h2 className="text-lg font-bold text-foreground">ক্রেতারা বলছেন</h2>
                {!isImageType && (
                  <div className="mt-1 flex items-center justify-center gap-1.5">
                    <Stars n={5} />
                    <span className="text-xs text-muted-foreground">{REVIEWS.length * 48}+ যাচাইকৃত রিভিউ</span>
                  </div>
                )}
              </div>
              {isImageType
                ? <ImageReviewSlider images={reviewImgs} />
                : <ReviewSlider />
              }
            </div>
          </section>
        )
      })()}

      {/* ═══════════════════════════════════════
          SECTION 4 — WHY US (short, punchy)
          ═══════════════════════════════════════ */}
      <section className="bg-primary/5 py-12">
        <div className="mx-auto max-w-5xl px-4">
          <div className="grid gap-8 sm:grid-cols-2 items-center">
            {/* Left: checklist */}
            <div>
              <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-primary">কেন আমরা?</p>
              <h2 className="mb-5 text-xl font-black leading-tight text-foreground">
                হাজারো ক্রেতার বিশ্বাসের কারণ
              </h2>
              <ul className="space-y-3">
                {WHY_US.map(t => (
                  <li key={t} className="flex items-start gap-2.5 text-sm text-foreground">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 mt-0.5">
                      <Check className="h-3 w-3 text-primary" />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            {/* Right: stat + CTA */}
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-primary/20 bg-background p-8 text-center">
              <div className="text-5xl font-black text-primary">১০০০+</div>
              <p className="font-semibold text-foreground">সন্তুষ্ট ক্রেতা</p>
              <div className="flex justify-center"><Stars n={5} /></div>
              <p className="text-sm text-muted-foreground max-w-[220px]">আমাদের ক্রেতারাই আমাদের সেরা পরিচয়। তাদের বিশ্বাসই আমাদের শক্তি।</p>
              <button
                onClick={handleBuy} disabled={!inStock || needsSelection}
                className="btn-order-3d relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-red-500 to-primary py-0 text-white disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none"
              >
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent" style={{ animation: 'shimmer 2.8s ease-in-out infinite' }} />
                <span className="relative flex items-center justify-center gap-2 py-3.5 text-sm font-black">
                  <Zap className="h-4 w-4 fill-white" />
                  এখনই কিনুন
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          SECTION 5 — CROSS-SELLS (exclusive offer)
          ═══════════════════════════════════════ */}
      {crossSells.length > 0 && (
        <section className="py-12">
          <style>{`
            @keyframes dash-march {
              to { stroke-dashoffset: -20; }
            }
            @keyframes cs-pulse {
              0%,100% { border-color: rgba(239,68,68,0.4); }
              50%      { border-color: rgba(239,68,68,0.9); }
            }
            .cs-card { animation: cs-pulse 2.2s ease-in-out infinite; }
          `}</style>
          <div className="mx-auto max-w-3xl px-4 flex flex-col gap-4">
            {crossSells.map((p, i) => {
              const discounted = Math.round(p.price * 0.85)
              return (
                <div
                  key={p.id}
                  className="cs-card relative rounded-xl border-2 border-dashed border-primary/50 bg-background"
                  style={{ animationDelay: `${i * 1.1}s` }}
                >
                  {/* Label */}
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="rounded-full border border-primary bg-background px-3 py-0.5 text-[11px] font-bold tracking-wide text-primary whitespace-nowrap">
                      বিশেষ অফার
                    </span>
                  </div>

                  <div className="flex items-center gap-4 p-4 pt-5">
                    {/* Thumbnail */}
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                      {p.image_url
                        ? <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                        : <div className="flex h-full items-center justify-center"><ShoppingBag className="h-6 w-6 text-muted-foreground/20" /></div>
                      }
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-foreground line-clamp-1">{p.name}</p>
                      {p.description && <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{p.description}</p>}
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-base font-black text-primary">{formatPrice(discounted)}</span>
                        <span className="text-xs text-muted-foreground line-through">{formatPrice(p.price)}</span>
                        <span className="text-[10px] font-bold text-primary">১৫% ছাড়</span>
                      </div>
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="px-4 pb-4">
                    <button
                      onClick={() => { if (needsSelection) return; addItem(product, qty, selectedVariant); addItem(p, 1); navigate('/checkout') }}
                      disabled={!inStock || needsSelection}
                      className="btn-order-3d flex w-full items-center justify-between rounded-2xl bg-gradient-to-b from-red-500 to-primary px-4 py-3 text-sm font-bold text-white focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span>হ্যাঁ! "{p.name}" ও নিতে চাই</span>
                      <span className="flex items-center gap-1.5 opacity-90">
                        <span>{formatPrice(discounted)}</span>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════
          SECTION 6 — FAQ (handle last objections)
          ═══════════════════════════════════════ */}
      <section className="bg-muted/30 py-12">
        <div className="mx-auto max-w-2xl px-4">
          <h2 className="mb-6 text-center text-lg font-bold text-foreground">সাধারণ জিজ্ঞাসা</h2>
          <div className="rounded-xl border border-border bg-background px-5 divide-y divide-border">
            {FAQS.map((f, i) => <FAQ key={i} q={f.q} a={f.a} />)}
          </div>
          {/* Final CTA after objections are handled */}
          <div className="relative mt-8 w-full">
            <span className="pointer-events-none absolute inset-0 rounded-2xl bg-primary" style={{ animation: 'pulse-ring 2s cubic-bezier(0.4,0,0.6,1) infinite' }} />
            <button
              onClick={handleBuy} disabled={!inStock || needsSelection}
              className="btn-order-3d relative w-full overflow-hidden rounded-2xl bg-gradient-to-b from-red-500 to-primary py-0 text-white disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none"
            >
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent" style={{ animation: 'shimmer 2.8s ease-in-out infinite' }} />
              <span className="relative flex flex-col items-center gap-0 py-4">
                <span className="flex items-center gap-2 text-[16px] font-black tracking-wide">
                  <Zap className="h-5 w-5 fill-white" />
                  এখনই অর্ডার করুন
                </span>
                <span className="text-[11px] font-medium text-white/75">ক্যাশ অন ডেলিভারি &nbsp;•&nbsp; ৭ দিনের রিটার্ন &nbsp;•&nbsp; ফ্রি শিপিং</span>
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          STICKY MOBILE CTA
          ═══════════════════════════════════════ */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-background/95 backdrop-blur-sm px-4 py-3 flex gap-2.5 sm:hidden">
        <button
          onClick={handleAdd} disabled={!inStock || needsSelection}
          className="flex-1 rounded-2xl border-2 border-primary py-3 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-white disabled:opacity-40 focus-visible:outline-none"
        >
          {added ? 'যোগ হয়েছে ✓' : 'কার্টে যোগ'}
        </button>
        <button
          onClick={handleBuy} disabled={!inStock || needsSelection}
          className="btn-order-3d flex-1 rounded-2xl bg-gradient-to-b from-red-500 to-primary py-3 text-sm font-black text-white disabled:opacity-50 focus-visible:outline-none"
        >
          <span className="flex items-center justify-center gap-1.5">
            <Zap className="h-4 w-4 fill-white" />
            অর্ডার করুন
          </span>
        </button>
      </div>

    </div>
  )
}
