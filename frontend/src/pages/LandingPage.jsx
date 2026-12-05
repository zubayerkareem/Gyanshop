import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { api } from '@/lib/api'
import { trackEvent } from '@/lib/metaPixel'
import LandingRenderer from '@/landing/LandingRenderer'
import WhatsAppButton from '@/components/WhatsAppButton'

export default function LandingPage() {
  const { slug } = useParams()
  const [page, setPage]   = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setPage(null); setError('')
    api.getLandingPage(slug).then(data => {
      setPage(data)
      document.title = data.title
      const product = data.products[0]?.product
      if (product) {
        trackEvent('ViewContent', {
          customData: {
            content_ids: data.products.map(e => String(e.product.id)), content_type: 'product', content_name: data.title,
            currency: 'BDT', value: Number(product.price) || 0,
          },
        })
      }
    }).catch(e => setError(e.message))
  }, [slug])

  if (error) return <p className="px-4 py-24 text-center text-muted-foreground">পেজটি পাওয়া যায়নি।</p>
  if (!page) return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>

  return (
    <>
      <LandingRenderer page={page} />
      {page.settings.whatsapp && <WhatsAppButton onLanding />}
    </>
  )
}
