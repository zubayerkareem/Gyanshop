import { useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, Loader2, Plus, Trash2, Upload, X } from 'lucide-react'
import { api } from '@/lib/api'
import RichEditor from '@/components/RichEditor'

const input = 'w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm'

function UploadButton({ multiple, onUploaded }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function pick(e) {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    setBusy(true); setError('')
    try {
      const urls = []
      for (const file of files) urls.push((await api.uploadImage(file)).url)
      onUploaded(urls)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return (
    <>
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-input px-3 py-1.5 text-xs hover:border-primary">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} আপলোড
        <input type="file" accept="image/*" multiple={multiple} disabled={busy} onChange={pick} className="hidden" />
      </label>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </>
  )
}

function move(list, from, to) {
  const next = [...list]
  if (to < 0 || to >= next.length) return next
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

function Control({ field, value, onChange }) {
  switch (field.type) {
    case 'textarea':
      return <textarea rows={3} className={input} value={value || ''} onChange={e => onChange(e.target.value)} />
    case 'richtext':
      return <RichEditor content={value || ''} onChange={onChange} />
    case 'number':
      return <input type="number" min="0" className={input} value={value ?? ''} onChange={e => onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
    case 'datetime':
      return <input type="datetime-local" className={input} value={value || ''} onChange={e => onChange(e.target.value)} />
    case 'select':
      return <select className={input} value={value || ''} onChange={e => onChange(e.target.value)}>{field.options.map(o => <option key={o} value={o}>{o}</option>)}</select>
    case 'toggle':
      return <input type="checkbox" className="h-4 w-4 accent-primary" checked={!!value} onChange={e => onChange(e.target.checked)} />
    case 'color':
      return (
        <div className="flex items-center gap-2">
          <input type="color" value={value || '#ffffff'} onChange={e => onChange(e.target.value)} className="h-8 w-12 rounded border border-input" />
          {value
            ? <button type="button" className="text-xs text-muted-foreground underline" onClick={() => onChange('')}>রিসেট</button>
            : <span className="text-xs text-muted-foreground">ডিফল্ট</span>}
        </div>
      )
    case 'image':
      return (
        <div className="flex items-center gap-2">
          {value && <><img src={value} alt="" className="h-12 w-12 rounded border object-cover" /><button type="button" aria-label="সরান" onClick={() => onChange('')}><X className="h-4 w-4" /></button></>}
          <UploadButton onUploaded={([url]) => onChange(url)} />
        </div>
      )
    case 'images': {
      const list = value || []
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {list.map((src, i) => (
              <div key={`${src}-${i}`} className="relative">
                <img src={src} alt="" className="aspect-square w-full rounded border object-cover" />
                <button type="button" aria-label="সরান" onClick={() => onChange(list.filter((_, n) => n !== i))} className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5 text-white"><X className="h-3 w-3" /></button>
                {i > 0 && <button type="button" aria-label="আগে নিন" onClick={() => onChange(move(list, i, i - 1))} className="absolute bottom-1 left-1 rounded-full bg-black/70 p-0.5 text-white"><ArrowLeft className="h-3 w-3" /></button>}
              </div>
            ))}
          </div>
          <UploadButton multiple onUploaded={urls => onChange([...list, ...urls])} />
        </div>
      )
    }
    case 'list': {
      const list = value || []
      return (
        <div className="space-y-2">
          {list.map((item, i) => (
            <div key={i} className="space-y-2 rounded-md border bg-muted/40 p-2">
              <div className="flex justify-end gap-2 text-muted-foreground">
                <button type="button" aria-label="উপরে" onClick={() => onChange(move(list, i, i - 1))}><ArrowUp className="h-3.5 w-3.5" /></button>
                <button type="button" aria-label="নিচে" onClick={() => onChange(move(list, i, i + 1))}><ArrowDown className="h-3.5 w-3.5" /></button>
                <button type="button" aria-label="মুছুন" className="text-destructive" onClick={() => onChange(list.filter((_, n) => n !== i))}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
              <Fields fields={field.itemFields} values={item} onChange={next => onChange(list.map((it, n) => n === i ? next : it))} />
            </div>
          ))}
          <button type="button" onClick={() => onChange([...list, {}])} className="flex items-center gap-1 text-xs text-primary"><Plus className="h-3.5 w-3.5" /> যোগ করুন</button>
        </div>
      )
    }
    default:
      return <input className={input} value={value || ''} onChange={e => onChange(e.target.value)} />
  }
}

export default function Fields({ fields, values, onChange }) {
  return (
    <div className="space-y-3">
      {fields.map(field => (
        <div key={field.key} className={field.type === 'toggle' ? 'flex items-center justify-between gap-2' : 'space-y-1'}>
          <span className="text-xs font-medium text-muted-foreground">{field.label}</span>
          <Control field={field} value={values[field.key]} onChange={v => onChange({ ...values, [field.key]: v })} />
        </div>
      ))}
    </div>
  )
}
