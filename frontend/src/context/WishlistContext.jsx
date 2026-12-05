import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { trackEvent } from '@/lib/metaPixel'

const KEY = 'wishlist_ids'
const WishlistContext = createContext(null)

// Only product IDs are persisted — price/stock/name are always re-fetched
// fresh from the product list, never cached here.
function loadIds() {
  try {
    const raw = localStorage.getItem(KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export function WishlistProvider({ children }) {
  const [ids, setIds] = useState(loadIds)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(ids)) } catch {}
  }, [ids])

  const isInWishlist = useCallback(id => ids.includes(id), [ids])

  const toggleItem = useCallback((product) => {
    if (!ids.includes(product.id)) {
      trackEvent('AddToWishlist', {
        customData: {
          content_ids:  [String(product.id)],
          content_type: 'product',
          content_name: product.name,
          currency:     'BDT',
          value:        parseFloat(product.price) || 0,
        },
      })
    }
    setIds(prev => prev.includes(product.id) ? prev.filter(i => i !== product.id) : [...prev, product.id])
  }, [ids])

  return (
    <WishlistContext.Provider value={{ ids, count: ids.length, isInWishlist, toggleItem }}>
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  return useContext(WishlistContext)
}
