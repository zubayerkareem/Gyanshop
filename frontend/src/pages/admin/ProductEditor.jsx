import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import RichEditor from '@/components/RichEditor'
import ImageField from '@/components/admin/ImageField'
import UspBuilder from '@/components/admin/UspBuilder'
import VariantsEditor from '@/components/admin/VariantBuilder'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Select, SelectTrigger, SelectContent, SelectItem, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter, DialogClose,
} from '@/components/ui/dialog'
import {
  ArrowLeft, Loader2, Plus, X, Trash2, Package,
} from 'lucide-react'

const EMPTY_FORM = {
  name: '', description: '', short_description: '', long_description: '',
  usp: [], price: '', image_url: '', gallery_images: [], video_url: '',
  stock: '', category_id: '', cross_sell_ids: '', review_type: 'text',
  review_images: [], options: [], variants: [],
}

export default function ProductEditor() {
  const { id }     = useParams()
  const isEdit     = !!id
  const navigate   = useNavigate()
  const { isAdmin } = useAuth()

  const [form, setForm]           = useState(EMPTY_FORM)
  const [products, setProducts]   = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading]     = useState(isEdit)
  const [saving, setSaving]       = useState(false)
  const [error, setError]         = useState(null)
  const [uploadingMain, setUploadingMain]     = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)
  const [uploadingReview, setUploadingReview]   = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting]   = useState(false)
  const galleryRef = useRef(null)

  const backToList = () => navigate('/admin/dashboard?tab=products')

  useEffect(() => {
    api.adminGetCategories().then(setCategories).catch(() => {})
    api.getProducts().then(setProducts).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isEdit) return
    setLoading(true)
    api.getProduct(id)
      .then(full => {
        let reviewImages = []
        try { reviewImages = JSON.parse(full.review_images || '[]') } catch {}
        let galleryImages = []
        try { galleryImages = JSON.parse(full.gallery_images || '[]') } catch {}
        let uspItems = []
        try { uspItems = JSON.parse(full.usp || '[]') } catch {}
        let options = []
        try { options = JSON.parse(full.options || '[]') } catch {}
        setForm({
          name:              full.name,
          description:       full.description || '',
          short_description: full.short_description || '',
          long_description:  full.long_description || '',
          usp:               Array.isArray(uspItems) ? uspItems : [],
          price:             full.price,
          image_url:         full.image_url || '',
          gallery_images:    Array.isArray(galleryImages) ? galleryImages : [],
          video_url:         full.video_url || '',
          stock:             full.stock,
          category_id:       full.category_id || '',
          cross_sell_ids:    full.cross_sell_ids || '',
          review_type:       full.review_type || 'text',
          review_images:     Array.isArray(reviewImages) ? reviewImages : [],
          options:           Array.isArray(options) ? options : [],
          variants:          Array.isArray(full.variants) ? full.variants : [],
        })
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  function handleChange(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleMainImage(file) {
    setUploadingMain(true)
    try {
      const { url } = await api.uploadImage(file)
      setForm(prev => ({ ...prev, image_url: url }))
    } catch (err) { setError(err.message) }
    finally { setUploadingMain(false) }
  }

  async function handleGalleryUpload(file) {
    setUploadingGallery(true)
    try {
      const { url } = await api.uploadImage(file)
      setForm(prev => ({ ...prev, gallery_images: [...(prev.gallery_images || []), url] }))
    } catch (err) { setError(err.message) }
    finally { setUploadingGallery(false) }
  }

  function removeGalleryImage(idx) {
    setForm(prev => ({ ...prev, gallery_images: prev.gallery_images.filter((_, i) => i !== idx) }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const payload = {
        ...form,
        price:          parseFloat(form.price) || 0,
        stock:          parseInt(form.stock || '0', 10),
        gallery_images: JSON.stringify(form.gallery_images || []),
        review_images:  JSON.stringify(form.review_images || []),
        usp:            JSON.stringify(form.usp || []),
        options:        JSON.stringify((form.options || []).filter(o => o.name && o.values.length)),
        variants:       (form.variants || []).map(v => ({
          ...v,
          price: parseFloat(v.price) || 0,
          stock: parseInt(v.stock || '0', 10),
        })),
      }
      if (isEdit) {
        await api.updateProduct(id, payload)
      } else {
        await api.addProduct(payload)
      }
      backToList()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    setConfirmDelete(false)
    setDeleting(true)
    try {
      await api.deleteProduct(id)
      backToList()
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  const hasVariants = (form.variants || []).length > 0
  const crossIds = form.cross_sell_ids ? form.cross_sell_ids.split(',') : ['', '']
  const cs1 = crossIds[0] || ''; const cs2 = crossIds[1] || ''
  const setCrossSell = (slot, val) => {
    const next = slot === 0 ? [val, cs2] : [cs1, val]
    setForm(prev => ({ ...prev, cross_sell_ids: next.filter(Boolean).join(',') }))
  }
  const crossSellOptions = products.filter(p => String(p.id) !== String(id))

  return (
    <div className="min-h-screen bg-muted/30">
      {/* ── Slim focus-mode top bar ── */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <Button type="button" variant="ghost" size="icon" onClick={backToList} aria-label="ফিরে যান">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2 min-w-0">
            <Package className="h-4 w-4 shrink-0 text-primary" />
            <h1 className="truncate text-sm font-semibold text-foreground sm:text-base">
              {isEdit ? `পণ্য সম্পাদনা${form.name ? `: ${form.name}` : ''}` : 'নতুন পণ্য যোগ করুন'}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isEdit && isAdmin && (
            <Button type="button" variant="ghost" size="icon" className="text-destructive hover:text-destructive"
              disabled={deleting} onClick={() => setConfirmDelete(true)} title="পণ্য মুছুন">
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={backToList}>বাতিল</Button>
          <Button type="submit" form="product-editor-form" size="sm" disabled={saving || loading} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সংরক্ষণ করুন
          </Button>
        </div>
      </header>

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
      ) : (
        <form id="product-editor-form" onSubmit={handleSubmit} className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* ── Main column ── */}
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <CardHeader className="py-4"><CardTitle className="text-base">মৌলিক তথ্য</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>পণ্যের নাম *</Label>
                    <Input name="name" required value={form.name} onChange={handleChange} placeholder="পণ্যের নাম" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>শর্ট ডেসক্রিপশন <span className="text-muted-foreground font-normal">(কোট স্টাইলে দেখাবে)</span></Label>
                    <Textarea name="short_description" value={form.short_description} onChange={handleChange} rows={2} placeholder="একটি চমৎকার বাক্যে পণ্যের সারাংশ..." />
                  </div>
                  <div className="space-y-1.5">
                    <Label>সংক্ষিপ্ত বিবরণ <span className="text-muted-foreground font-normal">(অন্যান্য)</span></Label>
                    <Textarea name="description" value={form.description} onChange={handleChange} rows={3} placeholder="পণ্যের সংক্ষিপ্ত বিবরণ..." />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-4"><CardTitle className="text-base">পণ্যের বিশেষত্ব</CardTitle></CardHeader>
                <CardContent>
                  <UspBuilder items={form.usp || []} onChange={val => setForm(prev => ({ ...prev, usp: val }))} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-4"><CardTitle className="text-base">লং ডেসক্রিপশন</CardTitle></CardHeader>
                <CardContent>
                  <RichEditor
                    key={isEdit ? id : 'new'}
                    content={form.long_description || ''}
                    onChange={html => setForm(prev => ({ ...prev, long_description: html }))}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-4"><CardTitle className="text-base">মিডিয়া</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>প্রধান ছবি</Label>
                    <ImageField value={form.image_url} uploading={uploadingMain} onChange={handleMainImage} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>গ্যালারি ছবি <span className="text-muted-foreground font-normal">(একাধিক — ঐচ্ছিক)</span></Label>
                    <div className="flex flex-wrap gap-2">
                      {(form.gallery_images || []).map((url, i) => (
                        <div key={i} className="relative h-16 w-16 shrink-0">
                          <img src={url} alt="" className="h-full w-full rounded-lg border border-border object-cover" />
                          <button type="button" onClick={() => removeGalleryImage(i)}
                            className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-white shadow">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                      <button type="button" onClick={() => galleryRef.current?.click()}
                        disabled={uploadingGallery}
                        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50">
                        {uploadingGallery ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                      </button>
                      <input ref={galleryRef} type="file" accept="image/*" className="hidden"
                        onChange={e => { if (e.target.files[0]) { handleGalleryUpload(e.target.files[0]); e.target.value = '' } }} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>ভিডিও URL <span className="text-muted-foreground font-normal">(YouTube / সরাসরি লিংক)</span></Label>
                    <Input name="video_url" value={form.video_url} onChange={handleChange} placeholder="https://youtube.com/watch?v=... অথবা https://..." />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-4">
                  <CardTitle className="text-base">ভ্যারিয়েন্ট</CardTitle>
                  <p className="text-xs text-muted-foreground">যেমন: সাইজ, রং — ঐচ্ছিক</p>
                </CardHeader>
                <CardContent>
                  <VariantsEditor
                    options={form.options || []}
                    variants={form.variants || []}
                    onChange={({ options, variants }) => setForm(f => ({ ...f, options, variants }))}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-4"><CardTitle className="text-base">রিভিউ</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <Label>রিভিউ টাইপ</Label>
                  <div className="flex gap-3">
                    {['text', 'image'].map(t => (
                      <label key={t} className={`flex cursor-pointer items-center gap-2 rounded-md border px-4 py-2 text-sm transition-colors ${form.review_type === t ? 'border-primary bg-primary/5 text-primary font-semibold' : 'border-border text-muted-foreground'}`}>
                        <input type="radio" name="review_type" value={t} checked={form.review_type === t}
                          onChange={handleChange} className="hidden" />
                        {t === 'text' ? 'টেক্সট রিভিউ' : 'স্ক্রিনশট রিভিউ'}
                      </label>
                    ))}
                  </div>
                  {form.review_type === 'image' && (
                    <div className="space-y-2">
                      {form.review_images.length > 0 && (
                        <div className="grid grid-cols-4 gap-2">
                          {form.review_images.map((url, i) => (
                            <div key={i} className="relative aspect-[9/16] overflow-hidden rounded-lg border border-border">
                              <img src={url} alt={`review-${i}`} className="h-full w-full object-cover" />
                              <button type="button"
                                onClick={() => setForm(prev => ({ ...prev, review_images: prev.review_images.filter((_, j) => j !== i) }))}
                                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] text-white shadow">
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      <label className={`flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-4 py-3 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors ${uploadingReview ? 'opacity-50 pointer-events-none' : ''}`}>
                        {uploadingReview ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                        {uploadingReview ? 'আপলোড হচ্ছে...' : 'স্ক্রিনশট যোগ করুন'}
                        <input type="file" accept="image/*" className="hidden" multiple
                          onChange={async (e) => {
                            const files = Array.from(e.target.files)
                            if (!files.length) return
                            setUploadingReview(true)
                            try {
                              const urls = await Promise.all(files.map(f => api.uploadImage(f).then(r => r.url)))
                              setForm(prev => ({ ...prev, review_images: [...prev.review_images, ...urls] }))
                            } catch (err) { setError(err.message) }
                            finally { setUploadingReview(false); e.target.value = '' }
                          }} />
                      </label>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* ── Sidebar column ── */}
            <div className="space-y-6">
              <Card>
                <CardHeader className="py-4"><CardTitle className="text-base">মূল্য ও স্টক</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>মূল্য (টাকা) {!hasVariants && '*'}</Label>
                    <Input name="price" type="number" min="0" step="0.01" required={!hasVariants}
                      disabled={hasVariants} value={form.price} onChange={handleChange} placeholder="0.00" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>স্টক পরিমাণ</Label>
                    <Input name="stock" type="number" min="0" disabled={hasVariants} value={form.stock} onChange={handleChange} placeholder="0" />
                  </div>
                  {hasVariants && (
                    <p className="text-xs text-muted-foreground">ভ্যারিয়েন্ট থেকে স্বয়ংক্রিয়ভাবে নির্ধারিত হবে</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-4"><CardTitle className="text-base">অর্গানাইজেশন</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>ক্যাটাগরি</Label>
                    <Select
                      value={form.category_id ? String(form.category_id) : 'none'}
                      onValueChange={v => setForm(f => ({ ...f, category_id: v === 'none' ? '' : v }))}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">— ক্যাটাগরি নেই —</SelectItem>
                        {categories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>ক্রস-সেল পণ্য <span className="text-muted-foreground font-normal">(সর্বোচ্চ ২টি)</span></Label>
                    <div className="grid grid-cols-1 gap-2">
                      {[0, 1].map(slot => (
                        <Select
                          key={slot}
                          value={(slot === 0 ? cs1 : cs2) || 'none'}
                          onValueChange={v => setCrossSell(slot, v === 'none' ? '' : v)}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">— পণ্য {slot + 1} বেছে নিন —</SelectItem>
                            {crossSellOptions.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      )}

      {/* Delete confirmation */}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>পণ্য মুছবেন?</DialogTitle>
            <DialogDescription>এই পণ্যটি চিরতরে মুছে ফেলা হবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button variant="destructive" onClick={handleDelete} className="gap-2">
              <Trash2 className="h-4 w-4" /> হ্যাঁ, মুছুন
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
