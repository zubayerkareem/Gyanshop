import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '@/context/CartContext'
import { api } from '@/lib/api'
import { formatPrice } from '@/lib/utils'
import { getDeviceId } from '@/lib/deviceId'
import { initMetaPixel, trackEvent } from '@/lib/metaPixel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Trash2 } from 'lucide-react'

// Fires the browser-side Meta Pixel Purchase event, deduped against the
// server-side CAPI Purchase event (fired from backend/api/orders.php) via
// the shared event_id the server returns. The base pixel script is already
// loaded app-wide (see lib/metaPixel.js), but we still await initMetaPixel()
// here in case this is the very first page the visitor lands on.
async function fireMetaPixelPurchase({ eventId, value, contents }) {
  const pixelId = await initMetaPixel()
  if (!pixelId || typeof window.fbq !== 'function') return

  window.fbq('track', 'Purchase', {
    currency: 'BDT',
    value,
    contents,
    content_type: 'product',
  }, { eventID: eventId })
}

export default function Checkout() {
  const { items, removeItem, clearCart, total } = useCart()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    customer_name:  '',
    customer_phone: '',
    customer_email: '',
    address:        '',
  })
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(null)

  const [shipping, setShipping] = useState({ delivery_charge_amount: 0, free_delivery_threshold: 0 })
  const [couponInput, setCouponInput]     = useState('')
  const [couponApplied, setCouponApplied] = useState(null) // { code, discount_amount } | null
  const [couponMessage, setCouponMessage] = useState(null)
  const [couponChecking, setCouponChecking] = useState(false)

  useEffect(() => {
    api.getShipping().then(setShipping).catch(() => {})
  }, [])

  const discount   = couponApplied?.discount_amount || 0
  const netTotal    = Math.max(0, total - discount)
  const deliveryEstimate = netTotal >= shipping.free_delivery_threshold ? 0 : shipping.delivery_charge_amount
  const grandTotal  = netTotal + deliveryEstimate

  async function handleApplyCoupon() {
    const code = couponInput.trim()
    if (!code) return
    setCouponChecking(true)
    setCouponMessage(null)
    try {
      const res = await api.validateCoupon({ code, subtotal: total })
      if (res.valid) {
        setCouponApplied({ code: code.toUpperCase(), discount_amount: res.discount_amount })
        setCouponMessage(null)
      } else {
        setCouponApplied(null)
        setCouponMessage(res.message || 'কুপন কোডটি সঠিক নয়')
      }
    } catch (err) {
      setCouponApplied(null)
      setCouponMessage(err.message)
    } finally {
      setCouponChecking(false)
    }
  }

  function handleRemoveCoupon() {
    setCouponApplied(null)
    setCouponInput('')
    setCouponMessage(null)
  }

  // Fire InitiateCheckout once when the customer lands on this page with a
  // non-empty cart.
  useEffect(() => {
    if (items.length === 0) return
    trackEvent('InitiateCheckout', {
      customData: {
        currency:     'BDT',
        value:        total,
        content_type: 'product',
        contents:     items.map(i => ({ id: String(i.product_id), quantity: i.quantity })),
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (items.length === 0) return

    setError(null)
    setLoading(true)

    try {
      const body = {
        ...form,
        device_id: getDeviceId(),
        coupon_code: couponApplied?.code || undefined,
        items: items.map(i => ({
          product_id: i.product_id,
          variant_id: i.variant_id || undefined,
          quantity:   i.quantity,
        })),
      }

      const {
        order_id, event_id,
        total: serverTotal, subtotal: serverSubtotal,
        delivery_charge: serverDelivery, discount_amount: serverDiscount,
      } = await api.createOrder(body)

      // Browser-side Pixel event (deduped with server CAPI via event_id)
      await fireMetaPixelPurchase({
        eventId:  event_id,
        value:    serverTotal,
        contents: items.map(i => ({ id: String(i.product_id), quantity: i.quantity })),
      })

      clearCart()
      navigate('/order-success', {
        state: {
          order_id,
          total:           serverTotal,
          subtotal:        serverSubtotal,
          delivery_charge: serverDelivery,
          discount_amount: serverDiscount,
        },
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-muted-foreground text-lg">আপনার কার্ট খালি।</p>
        <Button className="mt-6" onClick={() => navigate('/')}>পণ্য দেখুন</Button>
      </div>
    )
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-8">চেকআউট</h1>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Order summary */}
        <Card>
          <CardHeader>
            <CardTitle>অর্ডার সারসংক্ষেপ</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map(item => (
              <div key={`${item.product_id}-${item.variant_id ?? 'base'}`} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{item.product_name}</p>
                  {item.variant_label && (
                    <p className="text-xs text-muted-foreground">{item.variant_label}</p>
                  )}
                  <p className="text-sm text-muted-foreground">
                    {formatPrice(item.price)} × {item.quantity}
                  </p>
                </div>
                <p className="font-semibold shrink-0">{formatPrice(item.price * item.quantity)}</p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-destructive hover:text-destructive"
                  onClick={() => removeItem(item.product_id, item.variant_id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <Separator />

            {/* Coupon */}
            <div className="space-y-1.5">
              {couponApplied ? (
                <div className="flex items-center justify-between rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
                  <span className="font-medium text-primary">কুপন প্রয়োগ হয়েছে: {couponApplied.code}</span>
                  <button type="button" onClick={handleRemoveCoupon} className="text-xs text-muted-foreground hover:text-destructive transition-colors">
                    সরান
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="কুপন কোড"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={handleApplyCoupon} disabled={couponChecking || !couponInput.trim()}>
                    {couponChecking ? <Loader2 className="h-4 w-4 animate-spin" /> : 'প্রয়োগ করুন'}
                  </Button>
                </div>
              )}
              {couponMessage && <p className="text-xs text-destructive">{couponMessage}</p>}
            </div>

            <Separator />

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>সাবটোটাল</span>
                <span>{formatPrice(total)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-primary">
                  <span>কুপন ছাড়</span>
                  <span>−{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>ডেলিভারি চার্জ</span>
                <span>{deliveryEstimate === 0 ? 'ফ্রি' : formatPrice(deliveryEstimate)}</span>
              </div>
              {deliveryEstimate > 0 && shipping.free_delivery_threshold > 0 && (
                <p className="text-xs text-muted-foreground">
                  আরও {formatPrice(shipping.free_delivery_threshold - netTotal)} অর্ডার করলে ফ্রি ডেলিভারি!
                </p>
              )}
            </div>

            <Separator />
            <div className="flex justify-between font-bold text-lg">
              <span>মোট</span>
              <span className="text-primary">{formatPrice(grandTotal)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Customer form */}
        <Card>
          <CardHeader>
            <CardTitle>ডেলিভারি তথ্য</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="customer_name">আপনার নাম *</Label>
                <Input
                  id="customer_name"
                  name="customer_name"
                  placeholder="পূর্ণ নাম লিখুন"
                  required
                  value={form.customer_name}
                  onChange={handleChange}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer_phone">মোবাইল নম্বর *</Label>
                <Input
                  id="customer_phone"
                  name="customer_phone"
                  type="tel"
                  placeholder="01XXXXXXXXX"
                  required
                  value={form.customer_phone}
                  onChange={handleChange}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="customer_email">ইমেইল (ঐচ্ছিক)</Label>
                <Input
                  id="customer_email"
                  name="customer_email"
                  type="email"
                  placeholder="example@email.com"
                  value={form.customer_email}
                  onChange={handleChange}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="address">ডেলিভারি ঠিকানা *</Label>
                <Textarea
                  id="address"
                  name="address"
                  placeholder="বাড়ি/ফ্ল্যাট নং, রাস্তা, এলাকা, জেলা"
                  required
                  rows={4}
                  value={form.address}
                  onChange={handleChange}
                />
              </div>

              <Button type="submit" size="lg" className="w-full gap-2" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                অর্ডার নিশ্চিত করুন
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
