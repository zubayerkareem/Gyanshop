import React from 'react'
import { Loader2, Upload, ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

// ── Image upload field ────────────────────────────────────
export default function ImageField({ value, onChange, uploading }) {
  const ref = React.useRef(null)
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" className="gap-2"
          disabled={uploading} onClick={() => ref.current?.click()}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          ছবি আপলোড করুন
        </Button>
        <input ref={ref} type="file" accept="image/*" className="hidden"
          onChange={e => e.target.files[0] && onChange(e.target.files[0])} />
      </div>
      {value ? (
        <img src={value} alt="preview" className="h-24 w-24 rounded-md object-cover border" />
      ) : (
        <div className="flex h-24 w-24 items-center justify-center rounded-md border bg-muted">
          <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
        </div>
      )}
    </div>
  )
}
