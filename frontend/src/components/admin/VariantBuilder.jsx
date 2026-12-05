import { useState, useRef } from 'react'
import { Plus, X, Upload, Loader2, ImageIcon } from 'lucide-react'
import { api } from '@/lib/api'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'

// ── Variants editor (options + auto-generated variant table) ──
export function combosFromOptions(options) {
  return options.reduce((acc, opt) => {
    if (!opt.values.length) return acc
    if (acc.length === 0) return opt.values.map(v => [v])
    const next = []
    acc.forEach(combo => opt.values.forEach(v => next.push([...combo, v])))
    return next
  }, [])
}

// Recompute the variant row set from the current option values, preserving any
// existing row whose combination still applies (so edits already made to
// price/stock/sku/image aren't lost) and dropping rows for combinations that no
// longer exist. Used both by the manual "Generate Variants" button below and by
// ProductEditor's save handler, so a product can never end up saved with
// `options` set but no matching `variants` rows (which left it permanently
// unbuyable on the storefront — see Product.jsx's `needsSelection`).
export function syncVariantsWithOptions(options, variants) {
  const combos = combosFromOptions((options || []).filter(o => o.name && o.values.length))
  const existingByKey = new Map(
    (variants || []).map(v => [[v.option1, v.option2, v.option3].filter(Boolean).join(' / '), v])
  )
  return combos.map(combo => {
    const key = combo.join(' / ')
    return existingByKey.get(key) || {
      option1: combo[0] || null, option2: combo[1] || null, option3: combo[2] || null,
      sku: '', price: '', cost_price: '', stock: '', image_url: '',
    }
  })
}

function VariantImageField({ value, onChange }) {
  const [uploading, setUploading] = useState(false)
  const ref = useRef(null)
  async function handleFile(file) {
    setUploading(true)
    try {
      const { url } = await api.uploadImage(file)
      onChange(url)
    } catch {
      // silently ignored — the row simply keeps no image; the surrounding
      // product save will still succeed without a per-variant image
    } finally {
      setUploading(false)
    }
  }
  return (
    <div className="flex items-center gap-1.5">
      {value ? (
        <img src={value} alt="" className="h-8 w-8 rounded object-cover border" />
      ) : (
        <div className="flex h-8 w-8 items-center justify-center rounded border bg-muted">
          <ImageIcon className="h-3.5 w-3.5 text-muted-foreground/40" />
        </div>
      )}
      <button type="button" onClick={() => ref.current?.click()} disabled={uploading}
        className="text-muted-foreground hover:text-primary">
        {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
      </button>
      <input ref={ref} type="file" accept="image/*" className="hidden"
        onChange={e => e.target.files[0] && handleFile(e.target.files[0])} />
    </div>
  )
}

const variantKey = v => [v.option1, v.option2, v.option3].filter(Boolean).join(' / ')

export default function VariantsEditor({ options, variants, onChange, showCostPrice = false, defaultVariantKey = '', onDefaultChange }) {
  function updateOptions(next) { onChange({ options: next, variants }) }
  function updateVariants(next) { onChange({ options, variants: next }) }

  function addOption() {
    if (options.length >= 3) return
    updateOptions([...options, { name: '', values: [] }])
  }
  function removeOption(i) {
    updateOptions(options.filter((_, j) => j !== i))
  }
  function updateOptionName(i, name) {
    updateOptions(options.map((o, j) => j === i ? { ...o, name } : o))
  }
  function addValue(i, val) {
    val = val.trim()
    if (!val || options[i].values.includes(val)) return
    updateOptions(options.map((o, j) => j === i ? { ...o, values: [...o.values, val] } : o))
  }
  function removeValue(i, val) {
    updateOptions(options.map((o, j) => j === i ? { ...o, values: o.values.filter(v => v !== val) } : o))
  }

  function regenerate() {
    updateVariants(syncVariantsWithOptions(options, variants))
  }

  function updateVariantField(idx, field, val) {
    updateVariants(variants.map((v, j) => j === idx ? { ...v, [field]: val } : v))
  }
  function removeVariant(idx) {
    if (variantKey(variants[idx]) === defaultVariantKey) onDefaultChange?.('')
    updateVariants(variants.filter((_, j) => j !== idx))
  }

  const canGenerate = options.some(o => o.name && o.values.length > 0)

  return (
    <div className="space-y-4">
      {options.map((opt, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-border p-3">
          <div className="flex items-center gap-2">
            <Input
              value={opt.name}
              onChange={e => updateOptionName(i, e.target.value)}
              placeholder="অপশনের নাম (যেমন: সাইজ)"
              className="h-9 flex-1"
            />
            <button type="button" onClick={() => removeOption(i)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:border-destructive hover:text-destructive transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {opt.values.map(val => (
              <Badge key={val} variant="secondary" className="gap-1 pr-1">
                {val}
                <button type="button" onClick={() => removeValue(i, val)} className="ml-0.5 rounded-full p-0.5 hover:bg-black/10">
                  <X className="h-2.5 w-2.5" />
                </button>
              </Badge>
            ))}
            <input
              type="text"
              placeholder="মান লিখে Enter চাপুন"
              className="h-7 w-40 rounded-md border border-dashed border-border bg-background px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              onKeyDown={e => {
                if (e.key === 'Enter') { e.preventDefault(); addValue(i, e.currentTarget.value); e.currentTarget.value = '' }
              }}
            />
          </div>
        </div>
      ))}

      {options.length < 3 && (
        <button type="button" onClick={addOption} className="flex items-center gap-1.5 text-sm text-primary hover:underline focus:outline-none">
          <Plus className="h-4 w-4" /> অপশন যোগ করুন
        </button>
      )}

      {canGenerate && (
        <Button type="button" variant="outline" size="sm" onClick={regenerate}>
          ভ্যারিয়েন্ট তৈরি করুন
        </Button>
      )}

      {variants.length > 0 && (
        <div className="rounded-md border overflow-x-auto">
          {defaultVariantKey && (
            <button type="button" onClick={() => onDefaultChange?.('')}
              className="m-2 text-xs text-muted-foreground underline hover:text-primary">
              ডিফল্ট সরান
            </button>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">ডিফল্ট</TableHead>
                <TableHead>কম্বিনেশন</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>মূল্য</TableHead>
                {showCostPrice && <TableHead>ক্রয়মূল্য</TableHead>}
                <TableHead>স্টক</TableHead>
                <TableHead>ছবি</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {variants.map((v, i) => (
                <TableRow key={v.id ?? `new-${i}`}>
                  <TableCell>
                    <input
                      type="radio"
                      name="default-variant"
                      checked={defaultVariantKey !== '' && variantKey(v) === defaultVariantKey}
                      onChange={() => onDefaultChange?.(variantKey(v))}
                      title="ডিফল্ট ভ্যারিয়েন্ট"
                      className="h-4 w-4 accent-primary"
                    />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm font-medium">
                    {variantKey(v)}
                  </TableCell>
                  <TableCell>
                    <Input value={v.sku || ''} onChange={e => updateVariantField(i, 'sku', e.target.value)} className="h-8 w-24 text-xs" />
                  </TableCell>
                  <TableCell>
                    <Input type="number" min="0" step="0.01" value={v.price}
                      onChange={e => updateVariantField(i, 'price', e.target.value)} className="h-8 w-20 text-xs" placeholder="0.00" />
                  </TableCell>
                  {showCostPrice && (
                    <TableCell>
                      <Input type="number" min="0" step="0.01" value={v.cost_price ?? ''}
                        onChange={e => updateVariantField(i, 'cost_price', e.target.value)} className="h-8 w-20 text-xs" placeholder="0.00" />
                    </TableCell>
                  )}
                  <TableCell>
                    <Input type="number" min="0" value={v.stock}
                      onChange={e => updateVariantField(i, 'stock', e.target.value)} className="h-8 w-16 text-xs" placeholder="0" />
                  </TableCell>
                  <TableCell>
                    <VariantImageField value={v.image_url} onChange={url => updateVariantField(i, 'image_url', url)} />
                  </TableCell>
                  <TableCell>
                    <button type="button" onClick={() => removeVariant(i)} className="text-muted-foreground hover:text-destructive">
                      <X className="h-4 w-4" />
                    </button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
