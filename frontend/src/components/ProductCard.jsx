import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { ShoppingBag, Check, Heart } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import { useCart } from '@/context/CartContext'
import { useWishlist } from '@/context/WishlistContext'

export default function ProductCard({ product }) {
  const inStock          = product.stock > 0
  const navigate          = useNavigate()
  const { addItem }       = useCart()
  const { isInWishlist, toggleItem } = useWishlist()
  const [added, setAdded] = useState(false)
  const wished = isInWishlist(product.id)

  function handleAddToCart(e) {
    e.preventDefault()
    if (!inStock) return
    addItem(product, 1)
    setAdded(true)
    setTimeout(() => setAdded(false), 1600)
  }

  function handleToggleWishlist(e) {
    e.preventDefault()
    e.stopPropagation()
    toggleItem(product)
  }

  function handleOrderNow(e) {
    e.preventDefault()
    if (!inStock) return
    addItem(product, 1)
    navigate('/checkout')
  }

  return (
    <div className="group flex flex-col overflow-hidden rounded-[6px] border border-border bg-card transition-colors hover:border-primary">
      <Link
        to={`/product/${product.id}`}
        className="flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {/* Image */}
        <div className="relative aspect-square overflow-hidden bg-muted">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <ShoppingBag className="h-12 w-12 text-muted-foreground/20" />
            </div>
          )}
          {!inStock && (
            <span className="absolute left-2 top-2 rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-white">
              স্টক নেই
            </span>
          )}
          {inStock && (
            <span className="absolute left-2 top-2 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
              স্টকে আছে
            </span>
          )}
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={wished ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় যোগ করুন'}
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-sm transition-colors hover:bg-white"
          >
            <Heart className={`h-4 w-4 ${wished ? 'fill-red-500 text-red-500' : 'text-foreground'}`} />
          </button>
        </div>

        {/* Info */}
        <div className="flex flex-1 flex-col gap-3 p-3 pb-0">
          <div className="flex-1">
            <h3 className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
              {product.name}
            </h3>
          </div>
          <p className="text-base font-bold text-primary">{formatPrice(product.price)}</p>
        </div>
      </Link>

      {/* CTAs */}
      <div className="grid grid-cols-1 gap-2 p-3 pt-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleAddToCart}
          disabled={!inStock}
          className="flex items-center justify-center gap-1 rounded-md bg-black py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {added ? <Check className="h-3.5 w-3.5" /> : null}
          {added ? 'যোগ হয়েছে' : 'কার্টে যোগ করুন'}
        </button>
        <button
          type="button"
          onClick={handleOrderNow}
          disabled={!inStock}
          className="rounded-md bg-red-600 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          অর্ডার করুন
        </button>
      </div>
    </div>
  )
}
