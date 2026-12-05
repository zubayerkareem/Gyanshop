import { useEffect, useState } from 'react'
import { Loader2, Pencil, Power, Trash2, UserPlus } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const ROLES = { superadmin: 'সুপার অ্যাডমিন', admin: 'অ্যাডমিন', moderator: 'মডারেটর' }
const EMPTY = { id: null, username: '', password: '', role: 'admin' }

export default function UsersTab() {
  const [users, setUsers] = useState(null)
  const [form, setForm]   = useState(EMPTY)
  const [busy, setBusy]   = useState(false)
  const [error, setError] = useState('')

  const load = () => api.adminGetUsers().then(setUsers).catch(e => { setError(e.message); setUsers([]) })
  useEffect(() => { load() }, [])

  async function run(action) {
    setBusy(true); setError('')
    try { await action(); await load() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  function submit(e) {
    e.preventDefault()
    const { id, ...body } = form
    run(async () => {
      if (id) await api.adminUpdateUser(id, body)
      else await api.adminCreateUser(body)
      setForm(EMPTY)
    })
  }

  if (!users) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <Card>
        <CardHeader><CardTitle className="text-base">{form.id ? 'ইউজার এডিট' : 'নতুন ইউজার যোগ করুন'}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_180px_auto] lg:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="u-name">ইউজারনেম</Label>
              <Input id="u-name" required autoComplete="off" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-pass">পাসওয়ার্ড {form.id ? '(খালি = অপরিবর্তিত)' : '(কমপক্ষে ৮ অক্ষর)'}</Label>
              <Input id="u-pass" type="password" autoComplete="new-password" required={!form.id} minLength={8} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-role">রোল</Label>
              <select id="u-role" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                {Object.entries(ROLES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={busy} className="gap-2">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}{form.id ? 'সেভ' : 'যোগ করুন'}
              </Button>
              {form.id && <Button type="button" variant="outline" onClick={() => setForm(EMPTY)}>বাতিল</Button>}
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {users.map(u => {
          const active = Number(u.active) === 1
          return (
            <Card key={u.id}>
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <p className={`min-w-0 flex-1 truncate font-semibold ${active ? '' : 'text-muted-foreground line-through'}`}>{u.username}</p>
                <span className="rounded-full border px-2.5 py-0.5 text-xs font-semibold">{ROLES[u.role] || u.role}</span>
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${active ? 'border-green-300 bg-green-100 text-green-800' : 'border-red-300 bg-red-100 text-red-800'}`}>{active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}</span>
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" aria-label="এডিট" title="এডিট" onClick={() => setForm({ id: u.id, username: u.username, password: '', role: u.role })}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="outline" size="sm" disabled={busy} aria-label={active ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'} title={active ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}
                    onClick={() => run(() => api.adminUpdateUser(u.id, { active: !active }))}><Power className="h-4 w-4" /></Button>
                  <Button variant="outline" size="sm" disabled={busy} aria-label="মুছুন" title="মুছুন" className="text-destructive"
                    onClick={() => window.confirm(`"${u.username}" ইউজারটি মুছে ফেলবেন?`) && run(() => api.adminDeleteUser(u.id))}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
