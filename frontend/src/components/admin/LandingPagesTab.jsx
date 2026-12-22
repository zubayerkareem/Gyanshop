import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Copy, ExternalLink, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { formatPrice } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { TEMPLATES } from '@/landing/templates'

export default function LandingPagesTab() {
  const navigate = useNavigate()
  const [pages, setPages] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy]   = useState(false)

  const load = () => api.adminGetLandingPages().then(setPages).catch(e => { setError(e.message); setPages([]) })
  useEffect(() => { load() }, [])

  async function run(action) {
    setBusy(true); setError('')
    try { await action() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  const create = template => run(async () => {
    const { id } = await api.adminCreateLandingPage({
      title: template.name, slug: `${template.key}-${Date.now().toString(36)}`, status: 'draft',
      template_key: template.key, products: [], ...template.build(),
    })
    navigate(`/admin/landing/${id}`)
  })

  if (!pages) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div>
        <h3 className="mb-3 font-semibold">নতুন পেজ — টেমপ্লেট বেছে নিন</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TEMPLATES.map(t => (
            <button key={t.key} type="button" disabled={busy} onClick={() => create(t)}
              className="rounded-lg border bg-card p-3 text-left hover:border-primary disabled:opacity-60">
              <span className="flex h-24 items-center justify-center rounded-md text-white" style={{ background: t.color }}><Plus className="h-7 w-7" /></span>
              <span className="mt-2 block text-sm font-semibold">{t.name}</span>
              <span className="block text-xs text-muted-foreground">{t.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {pages.length === 0 && <p className="text-sm text-muted-foreground">এখনো কোনো ল্যান্ডিং পেজ নেই।</p>}
        {pages.map(p => (
          <Card key={p.id}>
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.title}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">/lp/{p.slug}</p>
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${p.status === 'published' ? 'border-green-300 bg-green-100 text-green-800' : 'border-yellow-300 bg-yellow-100 text-yellow-800'}`}>
                {p.status === 'published' ? 'প্রকাশিত' : 'ড্রাফট'}
              </span>
              <span className="text-xs text-muted-foreground">{p.orders}টি অর্ডার · {formatPrice(p.revenue)}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" aria-label="এডিট" onClick={() => navigate(`/admin/landing/${p.id}`)}><Pencil className="h-4 w-4" /></Button>
                {p.status === 'published' && <Button variant="outline" size="sm" asChild><a href={`/lp/${encodeURIComponent(p.slug)}`} target="_blank" rel="noreferrer" aria-label="দেখুন"><ExternalLink className="h-4 w-4" /></a></Button>}
                <Button variant="outline" size="sm" disabled={busy} aria-label="কপি" onClick={() => run(async () => { await api.adminDuplicateLandingPage(p.id); await load() })}><Copy className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" disabled={busy} aria-label="মুছুন" className="text-destructive"
                  onClick={() => window.confirm(`"${p.title}" মুছে ফেলবেন?`) && run(async () => { await api.adminDeleteLandingPage(p.id); await load() })}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
