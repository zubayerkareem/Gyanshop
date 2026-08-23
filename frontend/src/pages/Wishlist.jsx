import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Loader2 } from 'lucide-react'
import { api } from '@/lib/api'
import { useWishlist } from '@/context/WishlistContext'
import ProductCard from '@/components/ProductCard'
import { Button } from '@/components/ui/button'

export default function Wishlist() {
  const { ids } = useWishlist()
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)

  useEffect(() => {
    api.getProducts()
      .then(setProducts)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const wished = products.filter(p => ids.includes(p.id))

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 flex items-center gap-2 text-2xl font-bold">
        <Heart className="h-6 w-6 fill-primary text-primary" />
        পছন্দের তালিকা
      </h1>
      <p className="mb-8 text-sm text-muted-foreground">
        {ids.length > 0 ? `${ids.length}টি পণ্য সংরক্ষিত আছে` : 'আপনার পছন্দের তালিকা খালি'}
      </p>

      {loading && (
        <div className="flex justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      )}

      {!loading && error && (
        <p className="py-16 text-center text-destructive">{error}</p>
      )}

      {!loading && !error && ids.length === 0 && (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <Heart className="h-12 w-12 text-muted-foreground/30" />
          <p className="text-muted-foreground">এখনো কোনো পণ্য পছন্দের তালিকায় যোগ করেননি।</p>
          <Button asChild><Link to="/shop">পণ্য দেখুন</Link></Button>
        </div>
      )}

      {!loading && !error && ids.length > 0 && wished.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {wished.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  )
}
