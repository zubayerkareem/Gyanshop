import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '@/context/CartContext'
import { api } from '@/lib/api'
import { formatPrice } from '@/lib/utils'
import { getDeviceId } from '@/lib/deviceId'
import { calculateCartDelivery } from '@/lib/delivery'
import { trackEvent, firePurchase } from '@/lib/metaPixel'
import { getFbp, getFbc } from '@/lib/metaIds'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Trash2 } from 'lucide-react'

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

  const [zones, setZones] = useState([])
  const [zoneId, setZoneId] = useState('')
  const [couponInput, setCouponInput]     = useState('')
  const [couponApplied, setCouponApplied] = useState(null) // { code, discount_amount } | null
  const [couponMessage, setCouponMessage] = useState(null)
  const [couponChecking, setCouponChecking] = useState(false)

  useEffect(() => {
    api.getShipping().then(d => {
      const z = Array.isArray(d.zones) ? d.zones : []
      setZones(z)
      setZoneId(prev => prev || z[0]?.id || '')
    }).catch(() => {})
  }, [])

  const discount   = couponApplied?.discount_amount || 0
  const netTotal    = Math.max(0, total - discount)
  const zone = zones.find(z => z.id === zoneId) || zones[0]
  const { baseCharge, charge: deliveryEstimate, freeByProduct } = calculateCartDelivery(items, zone)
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
        content_ids:  items.map(i => String(i.product_id)),
        num_items:    items.reduce((n, i) => n + i.quantity, 0),
        contents:     items.map(i => ({ id: String(i.product_id), quantity: i.quantity, item_price: i.price })),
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
        delivery_zone: zone?.id,
        fbp: getFbp(),
        fbc: getFbc(),
        event_source_url: window.location.href,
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

      // Browser half of the Purchase pair — same event_id the server already queued.
      firePurchase({ eventId: event_id, value: serverTotal, items })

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

  const fieldClass = 'rounded-[8px] border-transparent shadow-[inset_0_0_0_1px_#dedede] focus-visible:shadow-[inset_0_0_0_2px_hsl(var(--primary))] focus-visible:ring-0 focus-visible:ring-offset-0'

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold mb-8">চেকআউট</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        {/* Customer form */}
        <Card className="rounded-[12px]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">ডেলিভারি তথ্য</CardTitle>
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
                  className={fieldClass}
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
                  className={fieldClass}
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
                  className={fieldClass}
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
                  className={fieldClass}
                />
              </div>

              {freeByProduct && (
                <div className="flex items-center justify-between rounded-[8px] border border-black bg-black/5 px-3 py-2.5 text-sm">
                  <span>ডেলিভারি</span>
                  <span className="font-semibold">ফ্রি ডেলিভারি</span>
                </div>
              )}

              {!freeByProduct && zones.length > 0 && (
                <div className="space-y-1.5">
                  <Label>ডেলিভারি এলাকা *</Label>
                  <div className="grid gap-2">
                    {zones.map(z => (
                      <label key={z.id}
                        className={`flex cursor-pointer items-center justify-between rounded-[8px] border px-3 py-2.5 text-sm ${zone?.id === z.id ? 'border-black bg-black/5' : 'border-[#dedede]'}`}>
                        <span className="flex items-center gap-2">
                          <input type="radio" name="delivery_zone" value={z.id}
                            checked={zone?.id === z.id} onChange={() => setZoneId(z.id)}
                            className="h-4 w-4 accent-black" />
                          {z.label}
                        </span>
                        <span className="font-medium">{formatPrice(calculateCartDelivery(items, z).charge)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <Button type="submit" size="lg" className="w-full gap-2 rounded-[8px]" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                অর্ডার নিশ্চিত করুন
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Order summary */}
        <Card className="rounded-[12px] border-[#dedede] bg-[#f5f5f5] lg:sticky lg:top-6 lg:self-start">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">অর্ডার সারসংক্ষেপ</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map(item => (
              <div key={`${item.product_id}-${item.variant_id ?? 'base'}`} className="flex items-center gap-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[8px] border border-[#dedede] bg-white">
                  {item.image_url && (
                    <img src={item.image_url} alt={item.product_name} className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{item.product_name}</p>
                  {item.variant_label && (
                    <p className="text-xs text-[#707070]">{item.variant_label}</p>
                  )}
                  <p className="text-sm text-[#707070]">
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

            <Separator className="bg-[#dedede]" />

            {/* Coupon */}
            <div className="space-y-1.5">
              {couponApplied ? (
                <div className="flex items-center justify-between rounded-[8px] border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
                  <span className="font-medium text-primary">কুপন প্রয়োগ হয়েছে: {couponApplied.code}</span>
                  <button type="button" onClick={handleRemoveCoupon} className="text-xs text-[#707070] hover:text-destructive transition-colors">
                    সরান
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="কুপন কোড"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value)}
                    className={`${fieldClass} min-w-0 bg-white`}
                  />
                  <Button type="button" variant="outline" className="rounded-[8px]" onClick={handleApplyCoupon} disabled={couponChecking || !couponInput.trim()}>
                    {couponChecking ? <Loader2 className="h-4 w-4 animate-spin" /> : 'প্রয়োগ করুন'}
                  </Button>
                </div>
              )}
              {couponMessage && <p className="text-xs text-destructive">{couponMessage}</p>}
            </div>

            <Separator className="bg-[#dedede]" />

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#707070]">
                <span>সাবটোটাল</span>
                <span>{formatPrice(total)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-primary">
                  <span>কুপন ছাড়</span>
                  <span>−{formatPrice(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#707070]">
                <span>ডেলিভারি চার্জ{!freeByProduct && zone ? ` (${zone.label})` : ''}</span>
                {deliveryEstimate === 0 && baseCharge > 0 ? (
                  <span className="flex items-center gap-1.5">
                    <span className="line-through">{formatPrice(baseCharge)}</span>
                    <span className="font-semibold text-black">ফ্রি</span>
                  </span>
                ) : (
                  <span>{deliveryEstimate === 0 ? 'ফ্রি' : formatPrice(deliveryEstimate)}</span>
                )}
              </div>
            </div>

            <Separator className="bg-[#dedede]" />
            <div className="flex justify-between font-bold text-lg">
              <span className="text-black">মোট</span>
              <span className="text-black">{formatPrice(grandTotal)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
