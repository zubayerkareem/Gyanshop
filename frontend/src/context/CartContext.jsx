import { createContext, useContext, useState, useCallback } from 'react'
import { trackEvent } from '@/lib/metaPixel'

const CartContext = createContext(null)

function variantLabel(variant) {
  if (!variant) return null
  return [variant.option1, variant.option2, variant.option3].filter(Boolean).join(' / ') || null
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([])

  const addItem = useCallback((product, quantity = 1, variant = null) => {
    const variant_id = variant?.id ?? null

    setItems(prev => {
      const existing = prev.find(i => i.product_id === product.id && i.variant_id === variant_id)
      if (existing) {
        return prev.map(i =>
          i.product_id === product.id && i.variant_id === variant_id
            ? { ...i, quantity: i.quantity + quantity }
            : i
        )
      }
      return [...prev, {
        product_id:    product.id,
        product_name:  product.name,
        variant_id,
        variant_label: variantLabel(variant),
        price:         parseFloat(variant?.price ?? product.price),
        image_url:     variant?.image_url || product.image_url,
        delivery_charges: (() => {
          try { return JSON.parse(product.delivery_charges || 'null') || {} } catch { return {} }
        })(),
        free_delivery:   Number(product.free_delivery) === 1,
        quantity,
      }]
    })

    const price = parseFloat(variant?.price ?? product.price) || 0
    trackEvent('AddToCart', {
      customData: {
        content_ids:   [String(product.id)],
        content_type:  'product',
        content_name:  product.name,
        currency:      'BDT',
        value:         price * quantity,
        num_items:     quantity,
        contents:      [{ id: String(product.id), quantity, item_price: price }],
      },
    })
  }, [])

  const removeItem = useCallback((product_id, variant_id = null) => {
    setItems(prev => prev.filter(i => !(i.product_id === product_id && i.variant_id === variant_id)))
  }, [])

  const clearCart = useCallback(() => setItems([]), [])

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, clearCart, total }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  return useContext(CartContext)
}
