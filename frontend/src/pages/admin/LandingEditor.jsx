import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowLeft, Copy, ExternalLink, GripVertical, Loader2, Monitor, Smartphone, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import Fields from '@/components/admin/LandingFields'
import { SECTION_TYPES, STYLE_FIELDS, newId, newSection } from '@/landing/registry'

const SETTING_FIELDS = [
  { key: 'primary', label: 'প্রধান রং', type: 'color' },
  { key: 'button', label: 'বাটনের রং', type: 'color' },
  { key: 'buttonText', label: 'বাটনের লেখার রং', type: 'color' },
  { key: 'bg', label: 'পেজের ব্যাকগ্রাউন্ড', type: 'color' },
  { key: 'textColor', label: 'পেজের লেখার রং', type: 'color' },
  { key: 'headingColor', label: 'হেডিংয়ের রং', type: 'color' },
  { key: 'headingPill', label: 'হেডিং রঙিন বক্সে', type: 'toggle' },
  { key: 'priceColor', label: 'অফার দামের রং', type: 'color' },
  { key: 'barColor', label: 'টপ বারের রং', type: 'color' },
  { key: 'barText', label: 'টপ বারের লেখার রং', type: 'color' },
  { key: 'stickyOldPrice', label: 'স্থির বার: আগের দাম', type: 'text' },
  { key: 'stickyPrice', label: 'স্থির বার: অফার দাম', type: 'text' },
  { key: 'animations', label: 'অ্যানিমেশন (ডিফল্ট চালু)', type: 'select', options: ['on', 'off'] },
  { key: 'dotted', label: 'ডট ব্যাকগ্রাউন্ড', type: 'toggle' },
  { key: 'stickyCta', label: 'মোবাইলে নিচে স্থির বাটন', type: 'toggle' },
  { key: 'stickyLabel', label: 'স্থির বাটনের লেখা', type: 'text' },
  { key: 'whatsapp', label: 'WhatsApp বাটন', type: 'toggle' },
  { key: 'footerText', label: 'ফুটার লেখা (খালি = ফুটার নেই)', type: 'text' },
  { key: 'thankYouTitle', label: 'ধন্যবাদ শিরোনাম', type: 'text' },
  { key: 'thankYouText', label: 'ধন্যবাদ বার্তা', type: 'textarea' },
]

const SEO_FIELDS = [
  { key: 'seo_title', label: 'শেয়ার / সার্চ টাইটেল (খালি = পেজের নাম)', type: 'text' },
  { key: 'seo_description', label: 'শেয়ার / সার্চ বিবরণ', type: 'textarea' },
  { key: 'og_image', label: 'শেয়ার ছবি (খালি = হিরো/প্রথম প্রোডাক্টের ছবি)', type: 'image' },
]

const input = 'w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm'

// Letters (Bengali included), numbers and hyphens only: the same rule the server enforces.
const cleanSlug = s => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}-]+/gu, '-').replace(/-{2,}/g, '-')
const trimSlug = s => cleanSlug(s).replace(/^-+|-+$/g, '')

// How the link will look when shared (mirrors the tags backend/seo.php writes).
function SharePreview({ page, products }) {
  const hero = page.sections.find(s => s.enabled && (s.props?.image || s.props?.images?.[0]))
  const firstProduct = products.find(p => p.id === page.products[0]?.product_id)
  const image = page.settings.og_image || hero?.props?.image || hero?.props?.images?.[0] || firstProduct?.image_url || ''
  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <div className="flex aspect-[1.91/1] items-center justify-center bg-muted">
        {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <span className="text-xs text-muted-foreground">ছবি নেই</span>}
      </div>
      <div className="space-y-0.5 border-t px-3 py-2">
        <p className="text-[10px] uppercase text-muted-foreground">{window.location.host}</p>
        <p className="line-clamp-2 text-sm font-semibold">{page.settings.seo_title || page.title}</p>
        {page.settings.seo_description && <p className="line-clamp-2 text-xs text-muted-foreground">{page.settings.seo_description}</p>}
      </div>
    </div>
  )
}

function Row({ section, active, onSelect, onToggle, onCopy, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id })
  const type = SECTION_TYPES[section.type]
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 rounded-md border bg-background px-2 py-2 ${active ? 'border-primary' : ''}`}>
      <button type="button" className="cursor-grab touch-none text-muted-foreground" aria-label="টেনে সরান" {...attributes} {...listeners}><GripVertical className="h-4 w-4" /></button>
      <button type="button" onClick={onSelect} className={`min-w-0 flex-1 truncate text-left text-sm font-medium ${section.enabled ? '' : 'text-muted-foreground line-through'}`}>{type?.label || section.type}</button>
      {!type?.fixed && (
        <>
          <button type="button" onClick={onCopy} aria-label="কপি" className="text-muted-foreground"><Copy className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={onRemove} aria-label="মুছুন" className="text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
          <Switch checked={section.enabled} onCheckedChange={onToggle} aria-label="অন/অফ" />
        </>
      )}
    </div>
  )
}

export default function LandingEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [page, setPage]         = useState(null)
  const [products, setProducts] = useState([])
  const [tab, setTab]           = useState('sections')
  const [selected, setSelected] = useState(null)
  const [device, setDevice]     = useState('mobile')
  const [dirty, setDirty]       = useState(false)
  const [saving, setSaving]     = useState(false)
  const [message, setMessage]   = useState(null) // { ok, text }
  const [ready, setReady]       = useState(0)
  const [savedSlug, setSavedSlug] = useState('')   // slug as stored on the server
  const [copied, setCopied]     = useState(false)
  const frame = useRef(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  useEffect(() => {
    Promise.all([api.adminGetLandingPage(id), api.getProducts()])
      .then(async ([data, list]) => {
        // The list endpoint has no variants; load them for the products in use.
        const full = await Promise.all(data.products.map(e => api.getProduct(e.product_id).catch(() => null)))
        setProducts(list.map(p => full.find(f => f?.id === p.id) || p))
        setPage(data)
        setSavedSlug(data.slug)
      })
      .catch(e => setMessage({ ok: false, text: e.message }))
  }, [id])

  const change = useCallback(patch => { setPage(prev => ({ ...prev, ...patch })); setDirty(true); setMessage(null) }, [])

  // Preview iframe: learn when it is ready, receive section clicks.
  useEffect(() => {
    function onMessage(e) {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return
      if (e.data?.type === 'lp-ready') setReady(n => n + 1)
      if (e.data?.type === 'lp-select') { setSelected(e.data.id); setTab('sections') }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  useEffect(() => {
    if (!page || !ready) return
    const draft = {
      ...page,
      products: page.products.map(e => ({ ...e, product: products.find(p => p.id === e.product_id) })).filter(e => e.product),
    }
    frame.current?.contentWindow?.postMessage({ type: 'lp-draft', page: draft, selectedId: selected }, window.location.origin)
  }, [page, products, selected, ready])

  useEffect(() => {
    if (!dirty) return
    const warn = e => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (!page) {
    return <div className="flex h-screen items-center justify-center">{message ? <p className="text-destructive">{message.text}</p> : <Loader2 className="h-8 w-8 animate-spin text-primary" />}</div>
  }

  const sections = page.sections
  const current = sections.find(s => s.id === selected)
  const setSections = next => change({ sections: next })
  const patchSection = patch => setSections(sections.map(s => s.id === selected ? { ...s, ...patch } : s))

  function select(sectionId) {
    setSelected(sectionId)
    const s = sections.find(x => x.id === sectionId)
    const anchor = s?.type === 'checkout' ? 'lp-checkout' : `lp-${sectionId}`
    frame.current?.contentWindow?.postMessage({ type: 'lp-scroll', anchor }, window.location.origin)
  }

  function onDragEnd({ active, over }) {
    if (!over || active.id === over.id) return
    setSections(arrayMove(sections, sections.findIndex(s => s.id === active.id), sections.findIndex(s => s.id === over.id)))
  }

  function add(type) {
    if (!type) return
    const section = newSection(type)
    const at = sections.findIndex(s => s.type === 'checkout')
    const next = [...sections]
    next.splice(at < 0 ? next.length : at, 0, section)
    setSections(next)
    setSelected(section.id)
  }

  async function addProduct(productId) {
    if (!productId) return
    const full = await api.getProduct(productId)
    setProducts(prev => prev.map(p => p.id === full.id ? full : p))
    change({ products: [...page.products, { product_id: full.id, badge: '', preselect: page.products.length === 0, default_qty: 1 }] })
  }
  const patchProduct = (productId, patch) => change({ products: page.products.map(e => e.product_id === productId ? { ...e, ...patch } : e) })

  async function save(status) {
    setSaving(true); setMessage(null)
    try {
      const slug = trimSlug(page.slug)
      if (!slug) throw new Error('পেজের লিংক খালি রাখা যাবে না')
      const body = { ...page, slug, status }
      await api.adminUpdateLandingPage(id, body)
      setPage(body); setSavedSlug(slug); setDirty(false)
      setMessage({ ok: true, text: status === 'published' ? 'প্রকাশিত হয়েছে' : 'ড্রাফট সেভ হয়েছে' })
    } catch (e) {
      setMessage({ ok: false, text: e.message })
    } finally {
      setSaving(false)
    }
  }

  const published = page.status === 'published'

  return (
    <div className="flex h-screen flex-col bg-muted">
      <header className="flex flex-wrap items-center gap-2 border-b bg-background px-3 py-2">
        <Button variant="ghost" size="sm" aria-label="ফিরে যান" onClick={() => (!dirty || window.confirm('সেভ না করা পরিবর্তন আছে। বের হবেন?')) && navigate('/admin/dashboard?tab=landing')}><ArrowLeft className="h-4 w-4" /></Button>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{page.title} <span className="font-normal text-muted-foreground">· {published ? 'প্রকাশিত' : 'ড্রাফট'}{dirty ? ' · অসংরক্ষিত' : ''}</span></span>
        {message && <span className={`text-xs ${message.ok ? 'text-green-600' : 'text-destructive'}`}>{message.text}</span>}
        <Button variant={device === 'mobile' ? 'secondary' : 'ghost'} size="sm" onClick={() => setDevice('mobile')} aria-label="মোবাইল"><Smartphone className="h-4 w-4" /></Button>
        <Button variant={device === 'desktop' ? 'secondary' : 'ghost'} size="sm" onClick={() => setDevice('desktop')} aria-label="ডেস্কটপ"><Monitor className="h-4 w-4" /></Button>
        {published && !dirty && <Button variant="outline" size="sm" asChild><a href={`/lp/${encodeURIComponent(page.slug)}`} target="_blank" rel="noreferrer" aria-label="লাইভ দেখুন"><ExternalLink className="h-4 w-4" /></a></Button>}
        <Button variant="outline" size="sm" disabled={saving} onClick={() => save('draft')}>{published ? 'আনপাবলিশ' : 'ড্রাফট সেভ'}</Button>
        <Button size="sm" disabled={saving} onClick={() => save('published')} className="gap-1">{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{published ? 'আপডেট' : 'প্রকাশ করুন'}</Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside className="h-1/2 w-full shrink-0 overflow-y-auto border-r bg-background p-3 md:h-auto md:w-[360px]">
          <div className="mb-3 grid grid-cols-3 gap-1">
            {[['sections', 'সেকশন'], ['products', 'প্রোডাক্ট'], ['page', 'পেজ সেটিংস']].map(([key, label]) => (
              <Button key={key} size="sm" variant={tab === key ? 'secondary' : 'ghost'} onClick={() => setTab(key)}>{label}</Button>
            ))}
          </div>

          {tab === 'sections' && (
            <div className="space-y-3">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-1.5">
                    {sections.map(s => (
                      <Row key={s.id} section={s} active={s.id === selected} onSelect={() => select(s.id)}
                        onToggle={enabled => setSections(sections.map(x => x.id === s.id ? { ...x, enabled } : x))}
                        onCopy={() => setSections(sections.flatMap(x => x.id === s.id ? [x, { ...structuredClone(x), id: newId() }] : [x]))}
                        onRemove={() => window.confirm('সেকশনটি মুছবেন?') && setSections(sections.filter(x => x.id !== s.id))} />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
              <select className={input} value="" onChange={e => add(e.target.value)}>
                <option value="">+ সেকশন যোগ করুন</option>
                {Object.entries(SECTION_TYPES).filter(([, t]) => !t.fixed).map(([key, t]) => <option key={key} value={key}>{t.label}</option>)}
              </select>

              {current && SECTION_TYPES[current.type] && (
                <div key={current.id} className="space-y-3 rounded-lg border p-3">
                  <p className="text-sm font-bold">{SECTION_TYPES[current.type].label}</p>
                  <Fields fields={SECTION_TYPES[current.type].fields} values={current.props} onChange={props => patchSection({ props })} />
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold">স্টাইল</summary>
                    <div className="mt-3"><Fields fields={STYLE_FIELDS} values={current.style || {}} onChange={style => patchSection({ style })} /></div>
                  </details>
                </div>
              )}
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">চেকআউট ফর্মে যে প্রোডাক্টগুলো দেখাবে।</p>
              {page.products.map(entry => (
                <div key={entry.product_id} className="space-y-2 rounded-md border p-3">
                  <div className="flex items-start gap-2">
                    <p className="min-w-0 flex-1 text-sm font-semibold">{products.find(p => p.id === entry.product_id)?.name || `Product #${entry.product_id} (নেই)`}</p>
                    <button type="button" aria-label="মুছুন" onClick={() => change({ products: page.products.filter(e => e.product_id !== entry.product_id) })}><Trash2 className="h-4 w-4 text-destructive" /></button>
                  </div>
                  <input className={input} placeholder="ব্যাজ, যেমন: সবার পছন্দ" value={entry.badge || ''} onChange={e => patchProduct(entry.product_id, { badge: e.target.value })} />
                  <div className="flex items-center justify-between text-xs">
                    <label className="flex items-center gap-1.5"><input type="checkbox" checked={!!entry.preselect} onChange={e => patchProduct(entry.product_id, { preselect: e.target.checked })} /> আগে থেকে সিলেক্টেড</label>
                    <label className="flex items-center gap-1.5">পরিমাণ <input type="number" min="1" className="w-16 rounded border border-input px-2 py-1" value={entry.default_qty || 1} onChange={e => patchProduct(entry.product_id, { default_qty: Math.max(1, Number(e.target.value) || 1) })} /></label>
                  </div>
                </div>
              ))}
              <select className={input} value="" onChange={e => addProduct(Number(e.target.value)).catch(err => setMessage({ ok: false, text: err.message }))}>
                <option value="">+ প্রোডাক্ট যোগ করুন</option>
                {products.filter(p => !page.products.some(e => e.product_id === p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}

          {tab === 'page' && (
            <div className="space-y-3">
              <label className="block space-y-1"><span className="text-xs font-medium text-muted-foreground">পেজের নাম (ব্রাউজার ট্যাবে দেখাবে)</span>
                <input className={input} value={page.title} onChange={e => change({ title: e.target.value })} /></label>
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-muted-foreground">পেজের লিংক (Permalink)</span>
                <div className="flex items-center gap-1 rounded-md border border-input bg-background px-2 text-sm">
                  <span className="shrink-0 text-xs text-muted-foreground">{window.location.host}/lp/</span>
                  <input className="min-w-0 flex-1 bg-transparent py-1.5 font-mono outline-none" value={page.slug}
                    onChange={e => change({ slug: cleanSlug(e.target.value) })}
                    onBlur={() => page.slug !== trimSlug(page.slug) && change({ slug: trimSlug(page.slug) })} />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <button type="button" className="text-primary underline" onClick={() => change({ slug: trimSlug(page.title) || `page-${Math.random().toString(36).slice(2, 6)}` })}>পেজের নাম থেকে তৈরি</button>
                  <button type="button" className="text-primary underline" onClick={async () => {
                    await navigator.clipboard?.writeText(`${window.location.origin}/lp/${encodeURIComponent(trimSlug(page.slug))}`)
                    setCopied(true); setTimeout(() => setCopied(false), 1800)
                  }}>{copied ? 'কপি হয়েছে ✓' : 'লিংক কপি'}</button>
                </div>
                {published && savedSlug && trimSlug(page.slug) !== savedSlug && (
                  <p className="text-xs text-amber-600">লিংক বদলালে পুরনো লিংক (/lp/{savedSlug}) নতুন লিংকে নিজে থেকে চলে যাবে। বিজ্ঞাপনে নতুন লিংক ব্যবহার করুন।</p>
                )}
              </div>
              <div className="space-y-3 rounded-lg border p-3">
                <p className="text-sm font-bold">শেয়ার ও SEO</p>
                <Fields fields={SEO_FIELDS} values={page.settings} onChange={settings => change({ settings })} />
                <SharePreview page={page} products={products} />
              </div>
              <Fields fields={SETTING_FIELDS} values={page.settings} onChange={settings => change({ settings })} />
            </div>
          )}
        </aside>

        <main className="flex min-h-0 flex-1 justify-center overflow-hidden p-3">
          <iframe ref={frame} src="/lp-preview" title="preview" className="h-full rounded-lg border bg-white shadow" style={{ width: device === 'mobile' ? 390 : '100%', maxWidth: '100%' }} />
        </main>
      </div>
    </div>
  )
}
