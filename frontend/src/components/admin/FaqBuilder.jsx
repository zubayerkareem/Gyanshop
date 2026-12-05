import { Plus, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export default function FaqBuilder({ items, onChange }) {
  function addItem() { onChange([...items, { question: '', answer: '' }]) }
  function removeItem(i) { onChange(items.filter((_, j) => j !== i)) }
  function updateItem(i, field, val) { onChange(items.map((f, j) => j === i ? { ...f, [field]: val } : f)) }
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="flex gap-2 rounded-lg border border-border p-3">
          <div className="flex-1 space-y-2">
            <Input
              value={item.question}
              onChange={e => updateItem(i, 'question', e.target.value)}
              placeholder="প্রশ্ন লিখুন"
              className="h-9"
            />
            <Textarea
              value={item.answer}
              onChange={e => updateItem(i, 'answer', e.target.value)}
              placeholder="উত্তর লিখুন"
              rows={2}
            />
          </div>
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
        <Plus className="h-4 w-4" /> আরেকটি প্রশ্ন যোগ করুন
      </button>
    </div>
  )
}
