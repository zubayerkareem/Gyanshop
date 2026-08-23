import { useState } from 'react'
import { Package, Loader2, Truck, MapPin } from 'lucide-react'
import { api } from '@/lib/api'
import { formatPrice, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'

// Same status set/labels as the admin panel (backend/api/admin/orders.php),
// kept as a small local copy here rather than importing the admin bundle.
const STATUS_MAP = {
  pending:   { label: 'পেন্ডিং',          cls: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
  confirmed: { label: 'কনফার্মড',          cls: 'bg-blue-100 text-blue-800 border-blue-300'       },
  packing:   { label: 'প্যাকিং',           cls: 'bg-violet-100 text-violet-800 border-violet-300' },
  warehouse: { label: 'গুদামে আছে',        cls: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
  courier:   { label: 'কুরিয়ারে পাঠানো', cls: 'bg-cyan-100 text-cyan-800 border-cyan-300'        },
  delivered: { label: 'ডেলিভারড',          cls: 'bg-green-100 text-green-800 border-green-300'    },
  cancelled: { label: 'বাতিল',             cls: 'bg-red-100 text-red-800 border-red-300'          },
  refunded:  { label: 'রিফান্ড হয়েছে',    cls: 'bg-orange-100 text-orange-800 border-orange-300' },
  returned:  { label: 'ফেরত এসেছে',        cls: 'bg-slate-100 text-slate-700 border-slate-300'    },
  fraud:     { label: 'বাতিল',             cls: 'bg-rose-100 text-rose-900 border-rose-400'       },
}

export default function TrackOrder() {
  const [orderId, setOrderId] = useState('')
  const [phone, setPhone]     = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(null)
  const [order, setOrder]     = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true); setError(null); setOrder(null)
    try {
      const result = await api.getOrderStatus(orderId.trim(), phone.trim())
      setOrder(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const status = order ? (STATUS_MAP[order.status] || STATUS_MAP.pending) : null

  return (
    <div className="container mx-auto max-w-lg px-4 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
          <Package className="h-6 w-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">অর্ডার ট্র্যাক করুন</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে আপনার অর্ডারের অবস্থা জানুন
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="orderId">অর্ডার নম্বর *</Label>
              <Input
                id="orderId"
                type="number"
                min="1"
                placeholder="যেমন: 1024"
                required
                value={orderId}
                onChange={e => setOrderId(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">মোবাইল নম্বর *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="01XXXXXXXXX"
                required
                value={phone}
                onChange={e => setPhone(e.target.value)}
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" size="lg" className="w-full gap-2" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              অর্ডার খুঁজুন
            </Button>
          </form>
        </CardContent>
      </Card>

      {order && (
        <Card className="mt-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">অর্ডার #{order.id}</CardTitle>
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.cls}`}>
              {status.label}
            </span>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground">{formatDate(order.created_at)}</p>

            {order.courier_tracking_code && (
              <div className="flex items-center gap-2 rounded-md border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-cyan-900">
                <Truck className="h-4 w-4 shrink-0" />
                <span>স্টিডফাস্ট ট্র্যাকিং কোড: <span className="font-mono font-semibold">{order.courier_tracking_code}</span></span>
              </div>
            )}

            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{order.address}</span>
            </div>

            <Separator />

            <div className="space-y-1.5">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span>{item.product_name} × {item.quantity}</span>
                  <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <Separator />

            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>সাবটোটাল</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-primary">
                  <span>কুপন ছাড় {order.coupon_code ? `(${order.coupon_code})` : ''}</span>
                  <span>−{formatPrice(order.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>ডেলিভারি চার্জ</span>
                <span>{order.delivery_charge === 0 ? 'ফ্রি' : formatPrice(order.delivery_charge)}</span>
              </div>
              <div className="flex justify-between pt-1 text-base font-bold">
                <span>মোট</span>
                <span className="text-primary">{formatPrice(order.total)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
