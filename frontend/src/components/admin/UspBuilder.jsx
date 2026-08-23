import { Plus, X, Truck, ShieldCheck, RefreshCw, Zap, Check, Star, Headphones, ArrowRight } from 'lucide-react'
import { Input } from '@/components/ui/input'

const USP_ICON_OPTIONS = [
  { value: 'truck',      label: 'ডেলিভারি',   Icon: Truck },
  { value: 'shield',     label: 'গ্যারান্টি',  Icon: ShieldCheck },
  { value: 'refresh',    label: 'রিটার্ন',     Icon: RefreshCw },
  { value: 'zap',        label: 'দ্রুত',       Icon: Zap },
  { value: 'check',      label: 'মান',         Icon: Check },
  { value: 'star',       label: 'বেস্ট',       Icon: Star },
  { value: 'headphones', label: 'সাপোর্ট',     Icon: Headphones },
  { value: 'arrow',      label: 'অফার',        Icon: ArrowRight },
]

export default function UspBuilder({ items, onChange }) {
  function addItem() { onChange([...items, { icon: 'check', text: '' }]) }
  function removeItem(i) { onChange(items.filter((_, j) => j !== i)) }
  function updateItem(i, field, val) { onChange(items.map((u, j) => j === i ? { ...u, [field]: val } : u)) }
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          {/* Icon picker */}
          <div className="flex shrink-0 gap-1 rounded-lg border border-input bg-background p-1">
            {USP_ICON_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                title={opt.label}
                onClick={() => updateItem(i, 'icon', opt.value)}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${item.icon === opt.value ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                <opt.Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          <Input
            value={item.text}
            onChange={e => updateItem(i, 'text', e.target.value)}
            placeholder="বিশেষত্বের বিবরণ লিখুন"
            className="flex-1 h-9"
          />
          <button
            type="button"
            onClick={() => removeItem(i)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:border-destructive hover:text-destructive transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="flex items-center gap-1.5 text-sm text-primary hover:underline focus:outline-none"
      >
        <Plus className="h-4 w-4" /> আরেকটি যোগ করুন
      </button>
    </div>
  )
}
