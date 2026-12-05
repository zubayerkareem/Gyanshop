import { useEffect, useState, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { X, ShoppingBag } from 'lucide-react'
import { api } from '@/lib/api'
import { timeAgo } from '@/lib/utils'

function renderTemplate(template, { customer, product }) {
  return template.replace('{customer}', customer).replace('{product}', product)
}

export default function SalesPopup() {
  const { pathname } = useLocation()
  // Hidden in the admin panel and on landing pages (they stay distraction-free).
  const isAdmin = pathname.startsWith('/admin') || pathname.startsWith('/lp')

  const [config, setConfig]   = useState(null) // { template, interval_seconds, display_seconds, sales }
  const [index, setIndex]     = useState(0)
  const [visible, setVisible] = useState(false)
  const [closed, setClosed]   = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    if (isAdmin) return
    api.getRecentSales()
      .then(data => {
        if (data.enabled && Array.isArray(data.sales) && data.sales.length > 0) {
          setConfig(data)
        }
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!config || closed) return

    let i = -1
    const displayMs = config.display_seconds * 1000
    const gapMs     = Math.max(1, config.interval_seconds - config.display_seconds) * 1000

    function cycle() {
      i = (i + 1) % config.sales.length
      setIndex(i)
      setVisible(true)
      timerRef.current = setTimeout(() => {
        setVisible(false)
        timerRef.current = setTimeout(cycle, gapMs)
      }, displayMs)
    }

    timerRef.current = setTimeout(cycle, 2000) // small initial delay before the first popup
    return () => clearTimeout(timerRef.current)
  }, [config, closed])

  if (isAdmin || !config || closed || !visible) return null

  const sale = config.sales[index]
  const product = sale.variant_label ? `${sale.product_name} (${sale.variant_label})` : sale.product_name
  const text = renderTemplate(config.template, { customer: sale.customer_name, product })

  return (
    <div className="fixed bottom-4 left-4 z-50 max-w-xs animate-in fade-in slide-in-from-left-4 duration-300">
      <div className="relative flex items-center gap-3 rounded-xl border border-border bg-background p-3 shadow-lg">
        <button
          type="button"
          onClick={() => setClosed(true)}
          aria-label="বন্ধ করুন"
          className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-foreground text-background shadow-sm"
        >
          <X className="h-3 w-3" />
        </button>

        <Link to={`/product/${sale.product_id}`} className="flex items-center gap-3">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            {sale.image_url
              ? <img src={sale.image_url} alt={product} className="h-full w-full object-cover" />
              : <div className="flex h-full items-center justify-center"><ShoppingBag className="h-5 w-5 text-muted-foreground/40" /></div>
            }
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium leading-snug text-foreground line-clamp-2">{text}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{timeAgo(sale.created_at)}</p>
          </div>
        </Link>
      </div>
    </div>
  )
}
