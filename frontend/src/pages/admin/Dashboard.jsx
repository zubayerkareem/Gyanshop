import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import RichEditor from '@/components/RichEditor'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useSite } from '@/context/SiteContext'
import { api } from '@/lib/api'
import { formatPrice, formatDate } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter, DialogClose,
} from '@/components/ui/dialog'
import {
  Select, SelectTrigger, SelectContent, SelectItem, SelectValue,
} from '@/components/ui/select'
import {
  LogOut, Trash2, Plus, Loader2, ChevronDown, ChevronUp, Package,
  ShoppingBag, Settings, Pencil, Upload, ImageIcon, LayoutTemplate,
  LayoutDashboard, ShoppingCart, TrendingUp, Users, DollarSign,
  Menu, X, ChevronRight, ArrowUpRight, ArrowDownRight, Clock, LayoutGrid, FileText, AlertTriangle,
  Download, Search, Phone, Mail, MapPin, UserCog, Shield, KeyRound, Newspaper, Eye, EyeOff, History,
  SlidersHorizontal, Play, Link2, MoveUp, MoveDown,
  Truck, ShieldCheck, RefreshCw, Zap, Check, Star, Headphones, ArrowRight, Ticket, Bell,
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts'
import { Rocket } from 'lucide-react'
import LandingPagesTab from '@/components/admin/LandingPagesTab'
import UsersTab from '@/components/admin/UsersTab'

// ── CSV export utility ────────────────────────────────────
function downloadCsv(rows, filename, cols) {
  const header = cols.map(c => `"${c.label}"`).join(',')
  const body   = rows.map(row =>
    cols.map(c => {
      const v = (row[c.key] ?? '').toString().replace(/"/g, '""')
      return `"${v}"`
    }).join(',')
  )
  const csv  = '﻿' + [header, ...body].join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

// ── Shared pagination bar ─────────────────────────────────
function PaginationBar({ page, totalPages, total, pageSize, onPage, onPageSize }) {
  if (total === 0) return null
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap border-t border-border px-3 py-2.5 text-xs text-muted-foreground">
      <div className="flex items-center gap-1.5">
        <span>প্রতি পেজে</span>
        <Select value={String(pageSize)} onValueChange={v => { onPageSize(Number(v)); onPage(1) }}>
          <SelectTrigger className="h-6 w-auto gap-1 rounded border-border px-1.5 py-0.5 text-xs shadow-none focus:ring-1 focus:ring-offset-0 [&>svg]:h-3 [&>svg]:w-3">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start">
            {[10, 20, 50, 100].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
        <span>· মোট {total}টি</span>
      </div>
      <div className="flex items-center gap-0.5">
        <button onClick={() => onPage(1)}           disabled={page === 1}          className="px-2 py-1 rounded hover:bg-muted disabled:opacity-30 font-mono">«</button>
        <button onClick={() => onPage(page - 1)}    disabled={page === 1}          className="px-2 py-1 rounded hover:bg-muted disabled:opacity-30 font-mono">‹</button>
        <span className="px-3 font-medium text-foreground">{page} / {totalPages || 1}</span>
        <button onClick={() => onPage(page + 1)}    disabled={page >= totalPages}  className="px-2 py-1 rounded hover:bg-muted disabled:opacity-30 font-mono">›</button>
        <button onClick={() => onPage(totalPages)}  disabled={page >= totalPages}  className="px-2 py-1 rounded hover:bg-muted disabled:opacity-30 font-mono">»</button>
      </div>
    </div>
  )
}

// ── Month labels (Bangla) for revenue/order charts ────────
const MONTH_LABELS_BN = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে']

// ── Orders Tab ────────────────────────────────────────────
function OrdersTab() {
  const { isAdmin }                 = useAuth()
  const [orders, setOrders]         = useState([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [viewingOrder, setViewingOrder]     = useState(null)
  const [editForm, setEditForm]             = useState(null)
  const [savingOrder, setSavingOrder]       = useState(false)
  const [orderEditError, setOrderEditError] = useState(null)
  const [deleting, setDeleting]     = useState(null)
  const [confirmId, setConfirmId]   = useState(null)
  const [selected, setSelected]       = useState(new Set())
  const [bulkConfirm, setBulkConfirm] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [page, setPage]               = useState(1)
  const [pageSize, setPageSize]       = useState(20)
  const [statusTab, setStatusTab]       = useState('all')
  const [bulkStatus, setBulkStatus]       = useState('')
  const [bulkApplying, setBulkApplying]   = useState(false)
  const [bulkMsg, setBulkMsg]             = useState('')
  const [courierConfirm, setCourierConfirm] = useState(null) // array of order ids pending confirmation
  const [sendingCourier, setSendingCourier] = useState(false)
  const [courierResult, setCourierResult]   = useState(null)
  const [orderNotes, setOrderNotes]         = useState([])
  const [orderHistory, setOrderHistory]     = useState([])
  const [loadingExtras, setLoadingExtras]   = useState(false)
  const [noteInput, setNoteInput]           = useState('')
  const [addingNote, setAddingNote]         = useState(false)

  const fetchOrders = useCallback(() => {
    setLoading(true); setSelected(new Set()); setPage(1)
    api.getOrders()
      .then(setOrders)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  function openView(order) {
    setViewingOrder(order)
    setEditForm({
      customer_name:  order.customer_name  || '',
      customer_phone: order.customer_phone || '',
      customer_email: order.customer_email || '',
      address:        order.address        || '',
    })
    setOrderEditError(null)
    setNoteInput('')
    setOrderNotes([]); setOrderHistory([])
    setLoadingExtras(true)
    Promise.all([api.getOrderNotes(order.id), api.getOrderHistory(order.id)])
      .then(([notes, history]) => { setOrderNotes(notes); setOrderHistory(history) })
      .catch(() => {})
      .finally(() => setLoadingExtras(false))
  }

  async function handleAddNote() {
    if (!noteInput.trim() || !viewingOrder) return
    setAddingNote(true)
    try {
      await api.addOrderNote(viewingOrder.id, noteInput.trim())
      const notes = await api.getOrderNotes(viewingOrder.id)
      setOrderNotes(notes)
      setNoteInput('')
    } catch (e) { setOrderEditError(e.message) }
    finally { setAddingNote(false) }
  }

  async function handleSaveOrder(e) {
    e.preventDefault()
    setSavingOrder(true); setOrderEditError(null)
    try {
      await api.updateOrder(viewingOrder.id, editForm)
      setOrders(prev => prev.map(o => o.id === viewingOrder.id ? { ...o, ...editForm } : o))
      setViewingOrder(null)
    } catch (err) { setOrderEditError(err.message) }
    finally { setSavingOrder(false) }
  }

  function toggleSelect(id, e) {
    e.stopPropagation()
    setSelected(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  }

  function toggleSelectAll() {
    const pageIds = paginated.map(o => o.id)
    const allPageSelected = pageIds.every(id => selected.has(id))
    setSelected(prev => {
      const next = new Set(prev)
      allPageSelected ? pageIds.forEach(id => next.delete(id)) : pageIds.forEach(id => next.add(id))
      return next
    })
  }

  async function handleDelete() {
    if (!confirmId) return
    setDeleting(confirmId); setConfirmId(null)
    try {
      await api.deleteOrder(confirmId)
      setOrders(prev => prev.filter(o => o.id !== confirmId))
      setSelected(prev => { const next = new Set(prev); next.delete(confirmId); return next })
    } catch (e) { setError(e.message) }
    finally { setDeleting(null) }
  }

  async function handleBulkDelete() {
    setBulkDeleting(true); setBulkConfirm(false)
    const ids = [...selected]
    try {
      await Promise.all(ids.map(id => api.deleteOrder(id)))
      setOrders(prev => prev.filter(o => !ids.includes(o.id)))
      setSelected(new Set())
    } catch (e) { setError(e.message) }
    finally { setBulkDeleting(false) }
  }

  async function handleSendToCourier() {
    const ids = courierConfirm || []
    setCourierConfirm(null); setSendingCourier(true)
    try {
      const result = await api.sendToCourier(ids)
      const applySent = o => {
        const sent = result.success.find(s => s.order_id === o.id)
        return sent
          ? { ...o, status: 'courier', courier_tracking_code: sent.tracking_code, courier_consignment_id: sent.consignment_id }
          : o
      }
      setOrders(prev => prev.map(applySent))
      setViewingOrder(prev => prev && applySent(prev))
      setCourierResult(result)
      setSelected(new Set())
    } catch (e) { setError(e.message) }
    finally { setSendingCourier(false) }
  }

  // Status config — value (API key), label (Bangla), colors
  const STATUS_MAP = {
    pending:   { label: 'পেন্ডিং',          cls: 'bg-yellow-100 text-yellow-800 border-yellow-300', dot: 'bg-yellow-500' },
    confirmed: { label: 'কনফার্মড',          cls: 'bg-blue-100 text-blue-800 border-blue-300',       dot: 'bg-blue-500'   },
    packing:   { label: 'প্যাকিং',           cls: 'bg-violet-100 text-violet-800 border-violet-300', dot: 'bg-violet-500' },
    warehouse: { label: 'গুদামে আছে',        cls: 'bg-indigo-100 text-indigo-800 border-indigo-300', dot: 'bg-indigo-500' },
    courier:   { label: 'কুরিয়ারে পাঠানো', cls: 'bg-cyan-100 text-cyan-800 border-cyan-300',        dot: 'bg-cyan-500'   },
    delivered: { label: 'ডেলিভারড',          cls: 'bg-green-100 text-green-800 border-green-300',    dot: 'bg-green-500'  },
    cancelled: { label: 'বাতিল',             cls: 'bg-red-100 text-red-800 border-red-300',          dot: 'bg-red-500'    },
    refunded:  { label: 'রিফান্ড হয়েছে',    cls: 'bg-orange-100 text-orange-800 border-orange-300', dot: 'bg-orange-500' },
    returned:  { label: 'ফেরত এসেছে',        cls: 'bg-slate-100 text-slate-700 border-slate-300',    dot: 'bg-slate-500'  },
    fraud:     { label: 'ফ্রড',              cls: 'bg-rose-100 text-rose-900 border-rose-400',       dot: 'bg-rose-600'   },
  }

  const [changingStatus, setChangingStatus] = useState(null)
  const [refundPrompt, setRefundPrompt]     = useState(null) // { orderId } | null
  const [refundAmount, setRefundAmount]     = useState('')
  const [refundReason, setRefundReason]     = useState('')

  async function handleStatusChange(orderId, newStatus) {
    if (newStatus === 'refunded') {
      const order = orders.find(o => o.id === orderId)
      setRefundAmount(order ? String(order.total) : '')
      setRefundReason('')
      setRefundPrompt({ orderId })
      return
    }
    setChangingStatus(orderId)
    try {
      await api.updateOrderStatus(orderId, newStatus)
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o))
      if (viewingOrder?.id === orderId) setViewingOrder(v => ({ ...v, status: newStatus }))
    } catch (e) { setError(e.message) }
    finally { setChangingStatus(null) }
  }

  // WooCommerce-style bulk action: pick a status for every ticked order, then Apply.
  // Each order goes through the normal status endpoint, so history and audit log stay accurate.
  // Refunds are left out because each one needs its own amount.
  async function applyBulkStatus() {
    const targets = orders.filter(o => selected.has(o.id) && o.status !== bulkStatus)
    if (!bulkStatus || targets.length === 0) { setBulkMsg('নির্বাচিত অর্ডারগুলো আগে থেকেই এই স্ট্যাটাসে আছে।'); return }
    setBulkApplying(true); setBulkMsg('')
    const done = new Set(); let failed = 0
    for (const o of targets) {
      try { await api.updateOrderStatus(o.id, bulkStatus); done.add(o.id) } catch { failed++ }
    }
    setOrders(prev => prev.map(o => done.has(o.id) ? { ...o, status: bulkStatus } : o))
    setBulkMsg(`${done.size}টি অর্ডার "${STATUS_MAP[bulkStatus].label}" করা হয়েছে${failed ? ` · ${failed}টি ব্যর্থ` : ''}`)
    setSelected(new Set()); setBulkStatus(''); setBulkApplying(false)
  }

  async function confirmRefund() {
    const orderId = refundPrompt.orderId
    setChangingStatus(orderId)
    try {
      const extra = { refund_amount: refundAmount, refund_reason: refundReason }
      await api.updateOrderStatus(orderId, 'refunded', extra)
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'refunded', ...extra } : o))
      if (viewingOrder?.id === orderId) setViewingOrder(v => ({ ...v, status: 'refunded', ...extra }))
      setRefundPrompt(null)
    } catch (e) { setError(e.message) }
    finally { setChangingStatus(null) }
  }

  // Tabs group the ten statuses into the few a shop owner watches day to day.
  const STATUS_TABS = [
    { key: 'all',        label: 'সব',        statuses: null },
    { key: 'pending',    label: 'পেন্ডিং',    statuses: ['pending'] },
    { key: 'processing', label: 'প্রসেসিং',   statuses: ['confirmed', 'packing', 'warehouse', 'courier'] },
    { key: 'complete',   label: 'কমপ্লিট',    statuses: ['delivered'] },
    { key: 'cancelled',  label: 'বাতিল',      statuses: ['cancelled'] },
    { key: 'other',      label: 'অন্যান্য',   statuses: ['refunded', 'returned', 'fraud'] },
  ]
  const tabCounts = Object.fromEntries(STATUS_TABS.map(tab => [tab.key, tab.statuses ? orders.filter(o => tab.statuses.includes(o.status)).length : orders.length]))
  const activeTab = STATUS_TABS.find(tab => tab.key === statusTab) || STATUS_TABS[0]
  const visible   = activeTab.statuses ? orders.filter(o => activeTab.statuses.includes(o.status)) : orders

  const totalPages   = Math.max(1, Math.ceil(visible.length / pageSize))
  const paginated    = visible.slice((page - 1) * pageSize, page * pageSize)
  const allSelected  = paginated.length > 0 && paginated.every(o => selected.has(o.id))
  const someSelected = paginated.some(o => selected.has(o.id)) && !allSelected

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
  if (error)   return <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>

  return (
    <>
      {/* Status tabs with live counts */}
      <div className="mb-4 flex flex-wrap gap-2" role="tablist">
        {STATUS_TABS.map(tab => (
          <button key={tab.key} type="button" role="tab" aria-selected={statusTab === tab.key}
            onClick={() => { setStatusTab(tab.key); setPage(1); setSelected(new Set()) }}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ${statusTab === tab.key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background hover:bg-muted'}`}>
            {tab.label}
            <span className={`rounded-full px-2 text-xs ${statusTab === tab.key ? 'bg-primary-foreground/20' : 'bg-muted text-muted-foreground'}`}>{tabCounts[tab.key]}</span>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">
          {activeTab.statuses ? `${activeTab.label}: ` : 'মোট '}{visible.length}টি অর্ডার
          {selected.size > 0 && <span className="ml-2 font-semibold text-foreground">· {selected.size}টি নির্বাচিত</span>}
        </p>
        <div className="flex items-center gap-2">
          {selected.size > 0 && (
            <div className="flex items-center gap-1.5">
              <Select value={bulkStatus} onValueChange={setBulkStatus}>
                <SelectTrigger className="h-8 w-[170px] text-xs"><SelectValue placeholder="বাল্ক অ্যাকশন…" /></SelectTrigger>
                <SelectContent align="end">
                  {Object.entries(STATUS_MAP).filter(([val]) => val !== 'refunded').map(([val, { label, dot }]) => (
                    <SelectItem key={val} value={val}><span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${dot}`} />{label}</span></SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" variant="outline" disabled={!bulkStatus || bulkApplying} onClick={applyBulkStatus} className="gap-1.5">
                {bulkApplying && <Loader2 className="h-3.5 w-3.5 animate-spin" />}প্রয়োগ করুন
              </Button>
            </div>
          )}
          {selected.size > 0 && (
            <Button
              variant="outline" size="sm"
              disabled={sendingCourier}
              onClick={() => setCourierConfirm([...selected])}
              className="gap-2"
            >
              {sendingCourier ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
              {selected.size}টি স্টিডফাস্টে পাঠান
            </Button>
          )}
          {isAdmin && selected.size > 0 && (
            <Button
              variant="destructive" size="sm"
              disabled={bulkDeleting}
              onClick={() => setBulkConfirm(true)}
              className="gap-2"
            >
              {bulkDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {selected.size}টি মুছুন
            </Button>
          )}
          {isAdmin && (
            <Button
              variant="outline" size="sm"
              className="gap-2"
              onClick={() => downloadCsv(
                visible.map(o => ({
                  ...o,
                  items: (o.items || []).map(i => `${i.product_name}${i.variant_label ? ` (${i.variant_label})` : ''}×${i.quantity}`).join('; '),
                })),
                `orders-${new Date().toISOString().slice(0,10)}.csv`,
                [
                  { key: 'id',              label: 'অর্ডার ID' },
                  { key: 'created_at',      label: 'তারিখ' },
                  { key: 'customer_name',   label: 'গ্রাহকের নাম' },
                  { key: 'customer_phone',  label: 'ফোন' },
                  { key: 'customer_email',  label: 'ইমেইল' },
                  { key: 'address',         label: 'ঠিকানা' },
                  { key: 'items',           label: 'পণ্যসমূহ' },
                  { key: 'total',           label: 'মোট (টাকা)' },
                  { key: 'status',          label: 'স্ট্যাটাস' },
                ]
              )}
            >
              <Download className="h-4 w-4" />
              CSV
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={fetchOrders}>রিফ্রেশ</Button>
        </div>
      </div>

      {bulkMsg && <p role="status" className="mb-3 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-green-800">{bulkMsg}</p>}

      {visible.length === 0 ? (
        <p className="text-center py-16 text-muted-foreground">{orders.length === 0 ? 'কোনো অর্ডার নেই।' : 'এই ট্যাবে কোনো অর্ডার নেই।'}</p>
      ) : (
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 px-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={el => { if (el) el.indeterminate = someSelected }}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 cursor-pointer accent-primary"
                  />
                </TableHead>
                <TableHead className="w-12">#</TableHead>
                <TableHead>গ্রাহক</TableHead>
                <TableHead>ফোন</TableHead>
                <TableHead>মোট</TableHead>
                <TableHead>স্ট্যাটাস</TableHead>
                <TableHead>তারিখ</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginated.map(order => (
                <React.Fragment key={order.id}>
                  <TableRow
                    className={`cursor-pointer transition-colors ${selected.has(order.id) ? 'bg-primary/5' : ''}`}
                    onClick={() => openView(order)}
                  >
                    <TableCell className="px-3" onClick={e => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.has(order.id)}
                        onChange={e => toggleSelect(order.id, e)}
                        className="h-4 w-4 cursor-pointer accent-primary"
                      />
                    </TableCell>
                    <TableCell className="font-medium text-muted-foreground">{order.id}</TableCell>
                    <TableCell className="font-medium">{order.customer_name}</TableCell>
                    <TableCell>{order.customer_phone}</TableCell>
                    <TableCell className="font-semibold text-primary">{formatPrice(order.total)}</TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <div className="relative inline-block">
                        {changingStatus === order.id
                          ? <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-muted text-muted-foreground">
                              <Loader2 className="h-3 w-3 animate-spin" />
                            </span>
                          : <Select value={order.status} onValueChange={val => handleStatusChange(order.id, val)}>
                              <SelectTrigger
                                onClick={e => e.stopPropagation()}
                                className={`h-auto w-auto gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-none focus:ring-1 focus:ring-offset-0 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:opacity-70 ${(STATUS_MAP[order.status] || STATUS_MAP.pending).cls}`}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent onClick={e => e.stopPropagation()} align="start">
                                {Object.entries(STATUS_MAP).map(([val, { label, dot }]) => (
                                  <SelectItem key={val} value={val}>
                                    <span className="flex items-center gap-2">
                                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
                                      {label}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                        }
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {formatDate(order.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {order.courier_tracking_code ? (
                          <span title={`স্টিডফাস্ট: ${order.courier_tracking_code}`}>
                            <Truck className="h-4 w-4 text-cyan-600" />
                          </span>
                        ) : (
                          <Button
                            variant="ghost" size="icon"
                            disabled={sendingCourier}
                            onClick={e => { e.stopPropagation(); setCourierConfirm([order.id]) }}
                            title="স্টিডফাস্টে পাঠান"
                          >
                            <Truck className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        )}
                        <Eye className="h-4 w-4 text-muted-foreground" />
                        {isAdmin && (
                          <Button
                            variant="ghost" size="icon"
                            className="text-destructive hover:text-destructive"
                            disabled={deleting === order.id}
                            onClick={e => { e.stopPropagation(); setConfirmId(order.id) }}
                          >
                            {deleting === order.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
          <PaginationBar
            page={page} totalPages={totalPages} total={visible.length}
            pageSize={pageSize} onPage={setPage} onPageSize={setPageSize}
          />
        </div>
      )}

      {/* Single delete confirmation */}
      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>অর্ডার মুছবেন?</DialogTitle>
            <DialogDescription>অর্ডার #{confirmId} চিরতরে মুছে ফেলা হবে।</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button variant="destructive" onClick={handleDelete}>হ্যাঁ, মুছুন</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk delete confirmation */}
      <Dialog open={bulkConfirm} onOpenChange={setBulkConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected.size}টি অর্ডার মুছবেন?</DialogTitle>
            <DialogDescription>
              নির্বাচিত {selected.size}টি অর্ডার চিরতরে মুছে ফেলা হবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button variant="destructive" onClick={handleBulkDelete} className="gap-2">
              <Trash2 className="h-4 w-4" /> হ্যাঁ, {selected.size}টি মুছুন
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send-to-courier confirmation */}
      <Dialog open={!!courierConfirm} onOpenChange={open => !open && setCourierConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>স্টিডফাস্টে পাঠাবেন?</DialogTitle>
            <DialogDescription>
              নির্বাচিত {courierConfirm?.length || 0}টি অর্ডার স্টিডফাস্ট কুরিয়ারে কনসাইনমেন্ট হিসেবে তৈরি হবে।
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button onClick={handleSendToCourier} className="gap-2">
              <Truck className="h-4 w-4" /> হ্যাঁ, পাঠান
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Send-to-courier result */}
      <Dialog open={!!courierResult} onOpenChange={open => !open && setCourierResult(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>স্টিডফাস্ট পাঠানোর ফলাফল</DialogTitle>
            <DialogDescription>
              সফল: {courierResult?.success?.length || 0} · ব্যর্থ: {courierResult?.failed?.length || 0} · আগেই পাঠানো হয়েছে: {courierResult?.skipped?.length || 0}
            </DialogDescription>
          </DialogHeader>
          {courierResult?.failed?.length > 0 && (
            <div className="space-y-1 max-h-48 overflow-y-auto rounded-md border border-destructive/30 bg-destructive/5 p-2.5 text-xs">
              {courierResult.failed.map((f, i) => (
                <div key={i}><span className="font-semibold">অর্ডার #{f.order_id}:</span> {f.reason}</div>
              ))}
            </div>
          )}
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বন্ধ করুন</Button></DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Refund details prompt — shown when status is changed to "refunded" */}
      <Dialog open={!!refundPrompt} onOpenChange={open => !open && setRefundPrompt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>রিফান্ডের বিবরণ</DialogTitle>
            <DialogDescription>অর্ডার #{refundPrompt?.orderId} রিফান্ড হিসেবে চিহ্নিত করার আগে বিবরণ দিন।</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>রিফান্ড পরিমাণ (৳)</Label>
              <Input type="number" min="0" value={refundAmount} onChange={e => setRefundAmount(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>কারণ</Label>
              <Textarea rows={2} value={refundReason} onChange={e => setRefundReason(e.target.value)} placeholder="যেমন: গ্রাহকের অনুরোধে বাতিল" />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button onClick={confirmRefund} disabled={changingStatus === refundPrompt?.orderId} className="gap-2">
              {changingStatus === refundPrompt?.orderId && <Loader2 className="h-4 w-4 animate-spin" />}
              রিফান্ড নিশ্চিত করুন
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Full order view / edit */}
      <Dialog open={!!viewingOrder} onOpenChange={open => !open && setViewingOrder(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          {viewingOrder && editForm && (
            <>
              <DialogHeader>
                <DialogTitle>অর্ডার #{viewingOrder.id}</DialogTitle>
                <DialogDescription className="flex items-center gap-2">
                  {formatDate(viewingOrder.created_at)}
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${(STATUS_MAP[viewingOrder.status] || STATUS_MAP.pending).cls}`}>
                    {(STATUS_MAP[viewingOrder.status] || STATUS_MAP.pending).label}
                  </span>
                </DialogDescription>
              </DialogHeader>

              {orderEditError && <Alert variant="destructive"><AlertDescription>{orderEditError}</AlertDescription></Alert>}

              <form onSubmit={handleSaveOrder} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>গ্রাহকের নাম</Label>
                    <Input
                      value={editForm.customer_name}
                      onChange={e => setEditForm(f => ({ ...f, customer_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>ফোন</Label>
                    <Input
                      value={editForm.customer_phone}
                      onChange={e => setEditForm(f => ({ ...f, customer_phone: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>ইমেইল</Label>
                  <Input
                    type="email"
                    value={editForm.customer_email}
                    onChange={e => setEditForm(f => ({ ...f, customer_email: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>ঠিকানা</Label>
                  <Textarea
                    rows={3}
                    value={editForm.address}
                    onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))}
                    required
                  />
                </div>

                <div className="rounded-md border border-border p-3">
                  {viewingOrder.courier_tracking_code ? (
                    <div className="flex items-center gap-2 text-sm">
                      <Truck className="h-4 w-4 text-cyan-600 shrink-0" />
                      <span>স্টিডফাস্ট ট্র্যাকিং কোড: <span className="font-mono font-semibold">{viewingOrder.courier_tracking_code}</span></span>
                    </div>
                  ) : (
                    <Button
                      type="button" variant="outline" size="sm" className="gap-2"
                      disabled={sendingCourier}
                      onClick={() => setCourierConfirm([viewingOrder.id])}
                    >
                      {sendingCourier ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
                      স্টিডফাস্টে পাঠান
                    </Button>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">অর্ডার আইটেম</p>
                  <div className="space-y-1.5 rounded-md border border-border p-3">
                    {(viewingOrder.items || []).map(item => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>
                          {item.product_name}
                          {item.variant_label && <span className="text-muted-foreground"> ({item.variant_label})</span>}
                          {' '}× {item.quantity}
                        </span>
                        <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
                      </div>
                    ))}
                    <Separator className="my-1" />
                    <div className="flex justify-between text-sm font-bold">
                      <span>মোট</span>
                      <span className="text-primary">{formatPrice(viewingOrder.total)}</span>
                    </div>
                  </div>
                </div>

                {viewingOrder.status === 'refunded' && (viewingOrder.refund_amount || viewingOrder.refund_reason) && (
                  <div className="rounded-md border border-orange-300 bg-orange-50 p-3 text-sm">
                    <p className="font-semibold text-orange-800">রিফান্ড তথ্য</p>
                    {viewingOrder.refund_amount && <p className="text-orange-700">পরিমাণ: {formatPrice(viewingOrder.refund_amount)}</p>}
                    {viewingOrder.refund_reason && <p className="text-orange-700">কারণ: {viewingOrder.refund_reason}</p>}
                  </div>
                )}

                {/* Status history timeline */}
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">স্ট্যাটাস হিস্ট্রি</p>
                  {loadingExtras ? (
                    <div className="flex justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
                  ) : orderHistory.length === 0 ? (
                    <p className="text-xs text-muted-foreground">এখনো কোনো স্ট্যাটাস পরিবর্তন হয়নি।</p>
                  ) : (
                    <div className="space-y-2 rounded-md border border-border p-3">
                      {orderHistory.map(h => (
                        <div key={h.id} className="flex items-start gap-2 text-xs">
                          <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${(STATUS_MAP[h.to_status] || STATUS_MAP.pending).dot}`} />
                          <div>
                            <p>
                              <span className="text-muted-foreground">{(STATUS_MAP[h.from_status] || {}).label || h.from_status || 'নতুন'} → </span>
                              <span className="font-semibold">{(STATUS_MAP[h.to_status] || {}).label || h.to_status}</span>
                            </p>
                            <p className="text-muted-foreground">{h.changed_by} · {formatDate(h.created_at)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Order notes */}
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">নোট</p>
                  <div className="space-y-2">
                    {!loadingExtras && orderNotes.map(n => (
                      <div key={n.id} className="rounded-md border border-border p-2.5 text-xs">
                        <p className="text-foreground">{n.note}</p>
                        <p className="mt-1 text-muted-foreground">{n.username} · {formatDate(n.created_at)}</p>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <Input
                        value={noteInput}
                        onChange={e => setNoteInput(e.target.value)}
                        placeholder="নোট লিখুন..."
                        className="h-9"
                      />
                      <Button type="button" size="sm" disabled={addingNote || !noteInput.trim()} onClick={handleAddNote} className="gap-1.5 shrink-0">
                        {addingNote ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                        যোগ করুন
                      </Button>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <DialogClose asChild><Button type="button" variant="outline">বাতিল</Button></DialogClose>
                  <Button type="submit" disabled={savingOrder} className="gap-2">
                    {savingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
                    সংরক্ষণ করুন
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

// ── Products Tab ──────────────────────────────────────────
function ProductsTab() {
  const { isAdmin }               = useAuth()
  const navigate                  = useNavigate()
  const [products, setProducts]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [deleting, setDeleting]   = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [selected, setSelected]         = useState(new Set())
  const [bulkConfirm, setBulkConfirm]   = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [page, setPage]                 = useState(1)
  const [pageSize, setPageSize]         = useState(20)
  const [settings, setSettings]         = useState({})
  const [lowStockOnly, setLowStockOnly] = useState(false)

  const fetchProducts = useCallback(() => {
    setLoading(true); setSelected(new Set()); setPage(1)
    Promise.all([api.getProducts(), api.getSettings()])
      .then(([p, s]) => { setProducts(p); setSettings(s) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  const lowStockThreshold = parseInt(settings.low_stock_threshold || '10', 10)
  const isLowStock        = p => Number(p.stock) <= lowStockThreshold
  const visibleProducts   = lowStockOnly ? products.filter(isLowStock) : products

  async function handleDelete() {
    if (!confirmId) return
    setDeleting(confirmId)
    setConfirmId(null)
    try {
      await api.deleteProduct(confirmId)
      setProducts(prev => prev.filter(p => p.id !== confirmId))
      setSelected(prev => { const next = new Set(prev); next.delete(confirmId); return next })
    } catch (e) {
      setError(e.message)
    } finally {
      setDeleting(null)
    }
  }

  async function handleBulkDelete() {
    setBulkDeleting(true); setBulkConfirm(false)
    const ids = [...selected]
    try {
      await Promise.all(ids.map(id => api.deleteProduct(id)))
      setProducts(prev => prev.filter(p => !ids.includes(p.id)))
      setSelected(new Set())
    } catch (e) { setError(e.message) }
    finally { setBulkDeleting(false) }
  }

  function toggleSelect(id) {
    setSelected(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  }

  function toggleSelectAll() {
    const pageIds = prodPage.map(p => p.id)
    const allPageSelected = pageIds.every(id => selected.has(id))
    setSelected(prev => {
      const next = new Set(prev)
      allPageSelected ? pageIds.forEach(id => next.delete(id)) : pageIds.forEach(id => next.add(id))
      return next
    })
  }

  const totalPages    = Math.max(1, Math.ceil(visibleProducts.length / pageSize))
  const prodPage      = visibleProducts.slice((page - 1) * pageSize, page * pageSize)
  const allSelected   = prodPage.length > 0 && prodPage.every(p => selected.has(p.id))
  const someSelected  = prodPage.some(p => selected.has(p.id)) && !allSelected

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <>
      {error && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">
          মোট {products.length}টি পণ্য
          {selected.size > 0 && <span className="ml-2 font-semibold text-foreground">· {selected.size}টি নির্বাচিত</span>}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { setLowStockOnly(v => !v); setPage(1) }}
            className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              lowStockOnly
                ? 'border-red-300 bg-red-50 text-red-700'
                : 'border-border text-muted-foreground hover:border-red-300 hover:text-red-600'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />শুধু লো স্টক
          </button>
          {isAdmin && selected.size > 0 && (
            <Button variant="destructive" size="sm" disabled={bulkDeleting} onClick={() => setBulkConfirm(true)} className="gap-2">
              {bulkDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {selected.size}টি মুছুন
            </Button>
          )}
          {isAdmin && (
            <Button onClick={() => navigate('/admin/products/new')} className="gap-2">
              <Plus className="h-4 w-4" />নতুন পণ্য যোগ করুন
            </Button>
          )}
        </div>
      </div>

      {/* Product list */}
      {visibleProducts.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">
          {lowStockOnly ? 'লো স্টকে কোনো পণ্য নেই।' : 'কোনো পণ্য নেই।'}
        </p>
      ) : (
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 px-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={el => { if (el) el.indeterminate = someSelected }}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 cursor-pointer accent-primary"
                  />
                </TableHead>
                <TableHead className="w-16">ছবি</TableHead>
                <TableHead>নাম</TableHead>
                <TableHead className="hidden sm:table-cell">ক্যাটাগরি</TableHead>
                <TableHead>মূল্য</TableHead>
                <TableHead>স্টক</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {prodPage.map(p => (
                <TableRow
                  key={p.id}
                  className={`cursor-pointer transition-colors ${selected.has(p.id) ? 'bg-primary/5' : ''}`}
                  onClick={() => navigate(`/admin/products/${p.id}/edit`)}
                >
                  <TableCell className="px-3" onClick={e => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected.has(p.id)}
                      onChange={() => toggleSelect(p.id)}
                      className="h-4 w-4 cursor-pointer accent-primary"
                    />
                  </TableCell>
                  <TableCell>
                    {p.image_url
                      ? <img src={p.image_url} alt={p.name} className="h-10 w-10 rounded object-cover border" />
                      : <div className="flex h-10 w-10 items-center justify-center rounded bg-muted"><ImageIcon className="h-5 w-5 text-muted-foreground/40" /></div>
                    }
                  </TableCell>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">{p.category_name || '—'}</TableCell>
                  <TableCell>{formatPrice(p.price)}</TableCell>
                  <TableCell>
                    <Badge
                      variant={p.stock <= 0 ? 'destructive' : isLowStock(p) ? 'outline' : 'default'}
                      className={p.stock > 0 && isLowStock(p) ? 'border-amber-300 bg-amber-50 text-amber-700' : ''}
                    >
                      {p.stock}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => navigate(`/admin/products/${p.id}/edit`)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {isAdmin && (
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"
                          disabled={deleting === p.id} onClick={() => setConfirmId(p.id)}>
                          {deleting === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PaginationBar
            page={page} totalPages={totalPages} total={products.length}
            pageSize={pageSize} onPage={setPage} onPageSize={setPageSize}
          />
        </div>
      )}

      {/* Delete confirmation */}
      {/* Single delete */}
      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>পণ্য মুছবেন?</DialogTitle>
            <DialogDescription>পণ্য #{confirmId} চিরতরে মুছে ফেলা হবে।</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button variant="destructive" onClick={handleDelete}>হ্যাঁ, মুছুন</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk delete */}
      <Dialog open={bulkConfirm} onOpenChange={setBulkConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected.size}টি পণ্য মুছবেন?</DialogTitle>
            <DialogDescription>
              নির্বাচিত {selected.size}টি পণ্য চিরতরে মুছে ফেলা হবে। এটি পূর্বাবস্থায় ফেরানো যাবে না।
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button variant="destructive" onClick={handleBulkDelete} className="gap-2">
              <Trash2 className="h-4 w-4" /> হ্যাঁ, {selected.size}টি মুছুন
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ── Meta server-side tracking status ──────────────────────
function CapiStatusCard() {
  const [status, setStatus] = useState(null)
  const [err, setErr]       = useState(null)

  useEffect(() => {
    api.getCapiStatus().then(setStatus).catch(e => setErr(e.message))
  }, [])

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Meta সার্ভার-সাইড ট্র্যাকিং স্ট্যাটাস</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-sm">
        {err && <p className="text-destructive">{err}</p>}
        {!status && !err && <Loader2 className="h-4 w-4 animate-spin" />}
        {status && (
          <>
            <p>
              অবস্থা:{' '}
              <span className={status.configured ? 'font-semibold text-green-600' : 'font-semibold text-destructive'}>
                {status.configured ? 'চালু' : 'বন্ধ / অসম্পূর্ণ (Pixel ID, Access Token ও CAPI চালু করুন)'}
              </span>
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['গত ২৪ ঘণ্টায় পাঠানো', status.sent_24h],
                ['মোট পাঠানো', status.counts.sent],
                ['অপেক্ষমাণ (রিট্রাই হবে)', status.counts.pending],
                ['ব্যর্থ', status.counts.failed],
              ].map(([label, n]) => (
                <div key={label} className="rounded-md border border-border p-3">
                  <p className="text-xl font-bold">{n}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
            {status.errors.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">সাম্প্রতিক ত্রুটি</p>
                {status.errors.map(e => (
                  <p key={e.id} className="break-all rounded bg-muted px-2 py-1 text-xs">
                    {e.event_name} (চেষ্টা {e.attempts}): {e.last_error}
                  </p>
                ))}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

// ── Settings Tab ──────────────────────────────────────────
function SettingsTab() {
  const [settings, setSettings] = useState({
    site_name:            '',
    site_logo_url:        '',
    seo_description:      '',
    og_image:             '',
    meta_pixel_id:        '',
    meta_access_token:    '',
    meta_test_event_code: '',
    meta_capi_enabled:    '0',
    meta_browser_pixel_enabled: '1',
    steadfast_api_key:    '',
    steadfast_secret_key: '',
    ticker_enabled:       '1',
    whatsapp_number:      '',
    low_stock_threshold:  '10',
  })
  const [tickerItems, setTickerItems] = useState([])
  const [zones, setZones]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState(null)
  const [success, setSuccess]   = useState(false)
  const [logoUploading, setLogoUploading] = useState(false)
  const [ogUploading, setOgUploading] = useState(false)

  async function uploadOgImage(file) {
    setOgUploading(true)
    try {
      const { url } = await api.uploadImage(file)
      setSettings(prev => ({ ...prev, og_image: url }))
    } catch (e) { setError(e.message) }
    finally { setOgUploading(false) }
  }

  async function uploadLogo(file) {
    setLogoUploading(true)
    try {
      const { url } = await api.uploadImage(file)
      setSettings(prev => ({ ...prev, site_logo_url: url }))
    } catch (e) { setError(e.message) }
    finally { setLogoUploading(false) }
  }

  useEffect(() => {
    api.getSettings()
      .then(data => {
        setSettings(prev => ({ ...prev, ...data }))
        let items = []
        try { items = JSON.parse(data.ticker_items || '[]') } catch {}
        setTickerItems(Array.isArray(items) ? items : [])
        let z = []
        try { z = JSON.parse(data.delivery_zones || '[]') } catch {}
        setZones(Array.isArray(z) ? z : [])
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function handleChange(e) {
    setSettings(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }
  function addTickerItem() { setTickerItems(prev => [...prev, '']) }
  function updateTickerItem(idx, val) { setTickerItems(prev => prev.map((t, i) => i === idx ? val : t)) }
  function removeTickerItem(idx) { setTickerItems(prev => prev.filter((_, i) => i !== idx)) }
  function addZone() { setZones(prev => [...prev, { id: `zone_${Date.now().toString(36)}`, label: '', charge: '' }]) }
  function updateZone(idx, field, val) { setZones(prev => prev.map((z, i) => i === idx ? { ...z, [field]: val } : z)) }
  function removeZone(idx) { setZones(prev => prev.filter((_, i) => i !== idx)) }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      const cleanZones = zones
        .filter(z => z.label.trim() && z.charge !== '' && !isNaN(Number(z.charge)))
        .map(z => ({ id: z.id, label: z.label.trim(), charge: Math.max(0, Number(z.charge)) }))
      await api.saveSettings({
        ...settings,
        ticker_items: JSON.stringify(tickerItems.filter(t => t.trim())),
        ...(cleanZones.length ? { delivery_zones: JSON.stringify(cleanZones) } : {}),
      })
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
    <Card>
      <CardHeader><CardTitle className="text-base">সাইট পরিচিতি</CardTitle></CardHeader>
      <CardContent>
        {error   && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert className="mb-4 border-green-200 bg-green-50 text-green-800"><AlertDescription>সেটিংস সফলভাবে সংরক্ষিত হয়েছে।</AlertDescription></Alert>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="site_name">সাইটের নাম</Label>
            <Input
              id="site_name"
              name="site_name"
              value={settings.site_name}
              onChange={handleChange}
              placeholder="আমার শপ"
            />
            <p className="text-xs text-muted-foreground">
              হেডারের লোগো টেক্সট ও ব্রাউজার ট্যাব টাইটেলে দেখাবে।
            </p>
          </div>

          <div className="space-y-2">
            <Label>লোগো</Label>
            <div className="flex items-center gap-4">
              <label className={`flex cursor-pointer items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:border-primary hover:text-primary transition-colors ${logoUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                {logoUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                লোগো আপলোড
                <input type="file" accept="image/*" className="hidden"
                  onChange={e => e.target.files[0] && uploadLogo(e.target.files[0])} />
              </label>
              {settings.site_logo_url && (
                <div className="relative flex h-16 items-center overflow-hidden rounded-xl border border-border bg-muted/30 px-3">
                  <img src={settings.site_logo_url} alt="" className="h-10 max-w-[140px] object-contain" />
                  <button type="button" onClick={() => setSettings(p => ({ ...p, site_logo_url: '' }))}
                    className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-white">×</button>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              দিলে হেডারে টেক্সটের বদলে এই লোগো দেখাবে। খালি রাখলে সাইটের নাম টেক্সট আকারে দেখাবে।
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="seo_description">সাইটের বিবরণ (SEO / শেয়ার)</Label>
            <Textarea
              id="seo_description"
              name="seo_description"
              rows={2}
              value={settings.seo_description || ''}
              onChange={handleChange}
              placeholder="এক-দুই লাইনে আপনার শপের পরিচয়"
            />
            <p className="text-xs text-muted-foreground">
              হোম পেজ এবং যেসব পেজের নিজস্ব বিবরণ নেই, সেগুলো ফেসবুক/হোয়াটসঅ্যাপে শেয়ার করলে এটি দেখাবে।
            </p>
          </div>

          <div className="space-y-2">
            <Label>ডিফল্ট শেয়ার ছবি</Label>
            <div className="flex items-center gap-4">
              <label className={`flex cursor-pointer items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:border-primary hover:text-primary transition-colors ${ogUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                {ogUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                ছবি আপলোড
                <input type="file" accept="image/*" className="hidden"
                  onChange={e => e.target.files[0] && uploadOgImage(e.target.files[0])} />
              </label>
              {settings.og_image && (
                <div className="relative overflow-hidden rounded-xl border border-border bg-muted/30">
                  <img src={settings.og_image} alt="" className="h-16 w-32 object-cover" />
                  <button type="button" onClick={() => setSettings(p => ({ ...p, og_image: '' }))}
                    className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-white">×</button>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              হোম, শপ, ব্লগ ও সাধারণ পেজ শেয়ার করলে এই ছবি দেখাবে। পণ্য, ব্লগ ও ল্যান্ডিং পেজ নিজের ছবি ব্যবহার করে। ১২০০×৬৩০ মাপের ছবি সবচেয়ে ভালো, তবে যেকোনো মাপ দিলে সাইট নিজে সুন্দর করে ফিট করে নেয়।
            </p>
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader><CardTitle className="text-base">Meta Conversions API সেটিংস</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">CAPI সক্রিয়</p>
              <p className="text-xs text-muted-foreground">সার্ভার-সাইড ইভেন্ট পাঠানো চালু/বন্ধ করুন</p>
            </div>
            <Switch
              checked={settings.meta_capi_enabled === '1'}
              onCheckedChange={checked =>
                setSettings(prev => ({ ...prev, meta_capi_enabled: checked ? '1' : '0' }))
              }
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">ব্রাউজার Pixel সক্রিয়</p>
              <p className="text-xs text-muted-foreground">
                চালু থাকলে ব্রাউজার ও সার্ভার দুই দিক থেকেই একই event_id দিয়ে ইভেন্ট যায় (Meta নিজে ডুপ্লিকেট মিলিয়ে নেয়)। বন্ধ করলে শুধু সার্ভার-সাইড।
              </p>
            </div>
            <Switch
              checked={settings.meta_browser_pixel_enabled !== '0'}
              onCheckedChange={checked =>
                setSettings(prev => ({ ...prev, meta_browser_pixel_enabled: checked ? '1' : '0' }))
              }
            />
          </div>

          <Separator />

          <div className="space-y-1.5">
            <Label htmlFor="meta_pixel_id">Meta Pixel ID</Label>
            <Input
              id="meta_pixel_id"
              name="meta_pixel_id"
              value={settings.meta_pixel_id}
              onChange={handleChange}
              placeholder="123456789012345"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="meta_access_token">Access Token</Label>
            <Input
              id="meta_access_token"
              name="meta_access_token"
              type="password"
              value={settings.meta_access_token}
              onChange={handleChange}
              placeholder="EAAxxxx..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="meta_test_event_code">Test Event Code (ঐচ্ছিক)</Label>
            <Input
              id="meta_test_event_code"
              name="meta_test_event_code"
              value={settings.meta_test_event_code}
              onChange={handleChange}
              placeholder="TEST12345"
            />
            <p className="text-xs text-muted-foreground">
              শুধু পরীক্ষার সময় ব্যবহার করুন। লাইভে খালি রাখুন।
            </p>
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader><CardTitle className="text-base">স্টিডফাস্ট কুরিয়ার সেটিংস</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="steadfast_api_key">API Key</Label>
            <Input
              id="steadfast_api_key"
              name="steadfast_api_key"
              type="password"
              value={settings.steadfast_api_key}
              onChange={handleChange}
              placeholder="Steadfast Api-Key"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="steadfast_secret_key">Secret Key</Label>
            <Input
              id="steadfast_secret_key"
              name="steadfast_secret_key"
              type="password"
              value={settings.steadfast_secret_key}
              onChange={handleChange}
              placeholder="Steadfast Secret-Key"
            />
            <p className="text-xs text-muted-foreground">
              Steadfast পোর্টাল থেকে সংগ্রহ করুন। এখানে সেট করলেই অর্ডার তালিকা থেকে "স্টিডফাস্টে পাঠান" চালু হবে।
            </p>
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader><CardTitle className="text-base">টিকার</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">টিকার সক্রিয়</p>
              <p className="text-xs text-muted-foreground">পেজের উপরে স্ক্রলিং বার্তা দেখান/লুকান</p>
            </div>
            <Switch
              checked={settings.ticker_enabled === '1'}
              onCheckedChange={checked =>
                setSettings(prev => ({ ...prev, ticker_enabled: checked ? '1' : '0' }))
              }
            />
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>বার্তাসমূহ</Label>
            {tickerItems.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <Input
                  value={item}
                  onChange={e => updateTickerItem(i, e.target.value)}
                  placeholder="যেমন: ১৮০০ টাকা অর্ডারে ডেলিভারি চার্জ ফ্রি!"
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={() => removeTickerItem(i)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addTickerItem}
              className="flex items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> বার্তা যোগ করুন
            </button>
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader><CardTitle className="text-base">হোয়াটসঅ্যাপ ফ্লোটিং বাটন</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="whatsapp_number">হোয়াটসঅ্যাপ নম্বর</Label>
            <Input
              id="whatsapp_number"
              name="whatsapp_number"
              value={settings.whatsapp_number}
              onChange={handleChange}
              placeholder="৮৮০১৭xxxxxxxx (কান্ট্রি কোডসহ, কোনো + বা স্পেস ছাড়া)"
            />
            <p className="text-xs text-muted-foreground">
              খালি রাখলে সাইটে ফ্লোটিং বাটনটি দেখাবে না। নম্বর দিলে পুরো সাইটে (অ্যাডমিন প্যানেল ছাড়া) একটি পালসিং হোয়াটসঅ্যাপ বাটন দেখাবে।
            </p>
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>

    <CapiStatusCard />

    <Card>
      <CardHeader><CardTitle className="text-base">ডেলিভারি এলাকা ও চার্জ</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {zones.map((z, i) => (
            <div key={z.id} className="flex items-center gap-2">
              <Input value={z.label} onChange={e => updateZone(i, 'label', e.target.value)}
                placeholder="এলাকার নাম (যেমন: ঢাকার ভিতরে)" className="flex-1" />
              <Input type="number" min="0" step="0.01" value={z.charge}
                onChange={e => updateZone(i, 'charge', e.target.value)} placeholder="চার্জ" className="w-28" />
              <button type="button" onClick={() => removeZone(i)} disabled={zones.length <= 1}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground hover:border-destructive hover:text-destructive disabled:opacity-30">
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={addZone} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
            <Plus className="h-4 w-4" /> এলাকা যোগ করুন
          </button>
          <p className="text-xs text-muted-foreground">
            চেকআউটে ক্রেতা এলাকা বেছে নেবেন। পণ্যভিত্তিক চার্জ পণ্য এডিটরে প্রতিটি এলাকার জন্য আলাদা দেওয়া যায় (খালি রাখলে এখানকার চার্জ প্রযোজ্য)।
          </p>
          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader><CardTitle className="text-base">লো স্টক এলার্ট</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="low_stock_threshold">স্টক থ্রেশহোল্ড</Label>
            <Input
              id="low_stock_threshold"
              name="low_stock_threshold"
              type="number"
              min="0"
              value={settings.low_stock_threshold}
              onChange={handleChange}
              placeholder="10"
            />
            <p className="text-xs text-muted-foreground">
              কোনো পণ্যের স্টক এই সংখ্যার সমান বা কম হলে "লো স্টক" হিসেবে দেখানো হবে (ড্যাশবোর্ড ও পণ্য তালিকায়)।
            </p>
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>
    </div>
  )
}

// ── Fraud Prevention Tab ──────────────────────────────────
function FraudTab() {
  const [settings, setSettings] = useState({
    fraud_check_enabled:   '0',
    fraud_block_by_ip:     '0',
    fraud_block_by_device: '1',
    fraud_block_by_phone:  '1',
    fraud_logic:           'OR',
    fraud_window_hours:    '24',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    api.getSettings()
      .then(data => setSettings(prev => ({ ...prev, ...data })))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function toggle(key) {
    setSettings(prev => ({ ...prev, [key]: prev[key] === '1' ? '0' : '1' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      await api.saveSettings(settings)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">অর্ডার ফ্রড প্রিভেনশন</CardTitle></CardHeader>
      <CardContent>
        {error   && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert className="mb-4 border-green-200 bg-green-50 text-green-800"><AlertDescription>সেটিংস সফলভাবে সংরক্ষিত হয়েছে।</AlertDescription></Alert>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">ফ্রড চেক সক্রিয়</p>
              <p className="text-xs text-muted-foreground">সম্পূর্ণ ফিচার চালু/বন্ধ করুন</p>
            </div>
            <Switch
              checked={settings.fraud_check_enabled === '1'}
              onCheckedChange={checked =>
                setSettings(prev => ({ ...prev, fraud_check_enabled: checked ? '1' : '0' }))
              }
            />
          </div>

          <Separator />

          <div className="space-y-3">
            <p className="text-sm font-medium">যেসব সিগন্যাল চেক করবে</p>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.fraud_block_by_phone === '1'}
                onChange={() => toggle('fraud_block_by_phone')}
                className="h-4 w-4 rounded border-border"
              />
              <span className="text-sm text-foreground">ফোন নম্বর</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.fraud_block_by_device === '1'}
                onChange={() => toggle('fraud_block_by_device')}
                className="h-4 w-4 rounded border-border"
              />
              <span className="text-sm text-foreground">ডিভাইস</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.fraud_block_by_ip === '1'}
                onChange={() => toggle('fraud_block_by_ip')}
                className="h-4 w-4 rounded border-border"
              />
              <span className="text-sm text-foreground">আইপি ঠিকানা</span>
              <span className="text-xs text-muted-foreground">(শেয়ার্ড ওয়াইফাই/অফিসে ভুল ব্লক হতে পারে)</span>
            </label>
          </div>

          <Separator />

          <div className="space-y-1.5">
            <Label htmlFor="fraud_logic">লজিক</Label>
            <Select
              value={settings.fraud_logic}
              onValueChange={val => setSettings(prev => ({ ...prev, fraud_logic: val }))}
            >
              <SelectTrigger id="fraud_logic"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="OR">OR — যেকোনো একটি মিললেই ব্লক</SelectItem>
                <SelectItem value="AND">AND — সবগুলো একই অর্ডারে মিললে ব্লক</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fraud_window_hours">টাইম উইন্ডো (ঘণ্টা)</Label>
            <Input
              id="fraud_window_hours"
              name="fraud_window_hours"
              type="number"
              min="1"
              value={settings.fraud_window_hours}
              onChange={e => setSettings(prev => ({ ...prev, fraud_window_hours: e.target.value }))}
            />
            <p className="text-xs text-muted-foreground">
              এই সময়ের মধ্যে একই সিগন্যাল দিয়ে আগের অর্ডার থাকলে নতুন অর্ডার ব্লক হবে।
            </p>
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

// ── Footer Tab ────────────────────────────────────────────
const LINK_COLS = [
  { key: 'footer_links_info',    label: 'তথ্য' },
  { key: 'footer_links_support', label: 'সাপোর্ট' },
  { key: 'footer_links_policy',  label: 'ক্রেতা নীতি' },
]

function normalizeLinkItems(raw) {
  let items = raw
  if (typeof items === 'string') { try { items = JSON.parse(items) } catch { items = [] } }
  if (!Array.isArray(items)) return []
  return items.map(it => typeof it === 'string' ? { label: it, slug: '' } : it)
}

function FooterTab() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState(null)
  const [success, setSuccess] = useState(false)

  const [fields, setFields] = useState({
    footer_shop_name: '', footer_tagline: '', footer_address: '',
    footer_phone: '', footer_email: '', footer_facebook: '',
    footer_twitter: '', footer_instagram: '',
  })
  const [linkItems, setLinkItems] = useState({
    footer_links_info: [], footer_links_support: [], footer_links_policy: [],
  })

  useEffect(() => {
    api.getFooterAdmin()
      .then(data => {
        setFields(prev => ({ ...prev, ...Object.fromEntries(Object.entries(data).filter(([k]) => !k.startsWith('footer_links_') && !k.startsWith('meta_'))) }))
        const li = {}
        LINK_COLS.forEach(({ key }) => { li[key] = normalizeLinkItems(data[key]) })
        setLinkItems(li)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function handleField(e) {
    setFields(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }
  function updateLink(key, idx, field, val) {
    setLinkItems(prev => ({ ...prev, [key]: prev[key].map((it, i) => i === idx ? { ...it, [field]: val } : it) }))
  }
  function addLink(key) {
    setLinkItems(prev => ({ ...prev, [key]: [...prev[key], { label: '', slug: '' }] }))
  }
  function removeLink(key, idx) {
    setLinkItems(prev => ({ ...prev, [key]: prev[key].filter((_, i) => i !== idx) }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true); setError(null); setSuccess(false)
    try {
      const payload = { ...fields }
      LINK_COLS.forEach(({ key }) => {
        payload[key] = JSON.stringify(linkItems[key].filter(it => it.label.trim()))
      })
      await api.saveFooter(payload)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error   && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {success && <Alert className="border-green-200 bg-green-50 text-green-800"><AlertDescription>ফুটার সফলভাবে সংরক্ষিত হয়েছে।</AlertDescription></Alert>}

      {/* Contact info */}
      <Card>
        <CardHeader><CardTitle className="text-base">যোগাযোগ তথ্য</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {[
            { name: 'footer_shop_name',  label: 'শপের নাম' },
            { name: 'footer_tagline',    label: 'ট্যাগলাইন' },
            { name: 'footer_address',    label: 'ঠিকানা' },
            { name: 'footer_phone',      label: 'ফোন নম্বর' },
            { name: 'footer_email',      label: 'ইমেইল' },
          ].map(f => (
            <div key={f.name} className="space-y-1.5">
              <Label>{f.label}</Label>
              <Input name={f.name} value={fields[f.name] || ''} onChange={handleField} />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Social links */}
      <Card>
        <CardHeader><CardTitle className="text-base">সোশ্যাল মিডিয়া লিংক</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {[
            { name: 'footer_facebook',  label: 'Facebook URL' },
            { name: 'footer_twitter',   label: 'Twitter URL' },
            { name: 'footer_instagram', label: 'Instagram URL' },
          ].map(f => (
            <div key={f.name} className="space-y-1.5">
              <Label>{f.label}</Label>
              <Input name={f.name} value={fields[f.name] || ''} onChange={handleField} placeholder="https://..." />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Link columns — label + slug editor */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">ফুটার লিংক কলাম</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">
            লেবেল = ফুটারে দেখানো নাম। স্লাগ = পেজের URL (যেমন: <code className="bg-muted px-1 rounded text-[11px]">about</code>, <code className="bg-muted px-1 rounded text-[11px]">faq</code>)
          </p>
        </CardHeader>
        <CardContent className="grid gap-8 sm:grid-cols-3">
          {LINK_COLS.map(col => (
            <div key={col.key} className="space-y-3">
              <p className="text-sm font-semibold text-foreground">{col.label}</p>
              <div className="space-y-2">
                <div className="grid grid-cols-[1fr_120px_32px] gap-1.5 mb-1">
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">লেবেল</span>
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">স্লাগ</span>
                  <span />
                </div>
                {linkItems[col.key].map((item, i) => (
                  <div key={i} className="grid grid-cols-[1fr_120px_32px] gap-1.5 items-center">
                    <Input
                      value={item.label}
                      onChange={e => updateLink(col.key, i, 'label', e.target.value)}
                      placeholder="লেবেল"
                      className="h-8 text-xs"
                    />
                    <Input
                      value={item.slug}
                      onChange={e => updateLink(col.key, i, 'slug', e.target.value)}
                      placeholder="about"
                      className="h-8 text-[11px] font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => removeLink(col.key, i)}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => addLink(col.key)}
                className="flex items-center gap-1.5 text-xs text-primary hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> লিংক যোগ করুন
              </button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Button type="submit" disabled={saving} className="gap-2">
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        ফুটার সংরক্ষণ করুন
      </Button>
    </form>
  )
}

// ── Pages Tab ─────────────────────────────────────────────
const EMPTY_PAGE = { slug: '', title: '', content: '' }

function PagesTab() {
  const [pages, setPages]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [mode, setMode]         = useState('list') // 'list' | 'edit' | 'create'
  const [current, setCurrent]   = useState(EMPTY_PAGE)
  const [saving, setSaving]     = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [error, setError]       = useState(null)
  const [success, setSuccess]   = useState(false)
  const [confirmDel, setConfirmDel] = useState(null)

  const fetchPages = useCallback(() => {
    setLoading(true)
    api.adminGetPages()
      .then(setPages)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchPages() }, [fetchPages])

  function openEdit(page) {
    setCurrent({ ...page }); setMode('edit'); setError(null); setSuccess(false)
  }
  function openCreate() {
    setCurrent(EMPTY_PAGE); setMode('create'); setError(null); setSuccess(false)
  }
  function backToList() {
    setMode('list'); setCurrent(EMPTY_PAGE); setSuccess(false); setError(null)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true); setError(null); setSuccess(false)
    try {
      if (mode === 'create') {
        await api.adminCreatePage(current)
        fetchPages()
        setMode('list')
      } else {
        await api.adminUpdatePage(current.slug, { title: current.title, content: current.content })
        setPages(prev => prev.map(p => p.slug === current.slug ? { ...p, ...current } : p))
        setSuccess(true)
        setTimeout(() => setSuccess(false), 3000)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(slug) {
    setDeleting(slug)
    try {
      await api.adminDeletePage(slug)
      setPages(prev => prev.filter(p => p.slug !== slug))
      if (mode !== 'list') backToList()
    } catch (err) { setError(err.message) }
    finally { setDeleting(null); setConfirmDel(null) }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  /* ── Editor view (edit or create) ── */
  if (mode === 'edit' || mode === 'create') {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={backToList}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronRight className="h-4 w-4 rotate-180" />
            সকল পেজ
          </button>
          {mode === 'edit' && (
            <button
              type="button"
              onClick={() => setConfirmDel(current.slug)}
              className="flex items-center gap-1.5 text-xs text-destructive hover:text-destructive/80 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              পেজ মুছুন
            </button>
          )}
        </div>

        {error   && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert className="border-green-200 bg-green-50 text-green-800"><AlertDescription>পেজ সংরক্ষিত হয়েছে।</AlertDescription></Alert>}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {mode === 'create' ? 'নতুন পেজ তৈরি করুন' : `সম্পাদনা — ${current.title}`}
            </CardTitle>
            {mode === 'edit' && (
              <code className="text-xs bg-muted px-2 py-1 rounded text-muted-foreground w-fit">/page/{current.slug}</code>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>পেজ শিরোনাম *</Label>
                  <Input
                    required
                    value={current.title}
                    onChange={e => setCurrent(p => ({ ...p, title: e.target.value }))}
                    placeholder="যেমন: আমাদের সম্পর্কে"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>
                    স্লাগ (URL) *
                    {mode === 'edit' && <span className="ml-1 text-xs text-muted-foreground">(পরিবর্তন করা যাবে না)</span>}
                  </Label>
                  <Input
                    required
                    readOnly={mode === 'edit'}
                    value={current.slug}
                    onChange={e => setCurrent(p => ({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') }))}
                    placeholder="যেমন: about"
                    className={`font-mono text-sm ${mode === 'edit' ? 'bg-muted text-muted-foreground' : ''}`}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>পেজের বিষয়বস্তু</Label>
                <RichEditor
                  key={current.slug + '-' + mode}
                  content={current.content || ''}
                  onChange={html => setCurrent(p => ({ ...p, content: html }))}
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <Button type="submit" disabled={saving} className="gap-2">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'create' ? 'পেজ তৈরি করুন' : 'সংরক্ষণ করুন'}
                </Button>
                <button type="button" onClick={backToList} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  বাতিল
                </button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Delete confirmation dialog */}
        <Dialog open={!!confirmDel} onOpenChange={() => setConfirmDel(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>পেজ মুছবেন?</DialogTitle>
              <DialogDescription>
                <code className="bg-muted px-1.5 py-0.5 rounded text-sm">{confirmDel}</code> পেজটি স্থায়ীভাবে মুছে যাবে। এই কাজ পূর্বাবস্থায় ফেরানো যাবে না।
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" size="sm">বাতিল</Button>
              </DialogClose>
              <Button
                variant="destructive"
                size="sm"
                disabled={!!deleting}
                onClick={() => handleDelete(confirmDel)}
                className="gap-2"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                মুছুন
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  /* ── List view ── */
  return (
    <div className="space-y-5">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">পেজসমূহ</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{pages.length}টি পেজ</p>
        </div>
        <Button onClick={openCreate} className="gap-2" size="sm">
          <Plus className="h-4 w-4" />
          নতুন পেজ
        </Button>
      </div>

      <Card>
        <div className="divide-y divide-border">
          {pages.length === 0 && (
            <p className="py-10 text-center text-sm text-muted-foreground">কোনো পেজ নেই।</p>
          )}
          {pages.map(page => (
            <div key={page.slug} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{page.title}</p>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">/page/{page.slug}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs gap-1.5" onClick={() => openEdit(page)}>
                  <Pencil className="h-3 w-3" />
                  সম্পাদনা
                </Button>
                <button
                  onClick={() => setConfirmDel(page.slug)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Delete confirmation */}
      <Dialog open={!!confirmDel} onOpenChange={() => setConfirmDel(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>পেজ মুছবেন?</DialogTitle>
            <DialogDescription>
              <code className="bg-muted px-1.5 py-0.5 rounded text-sm">{confirmDel}</code> পেজটি স্থায়ীভাবে মুছে যাবে।
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" size="sm">বাতিল</Button>
            </DialogClose>
            <Button
              variant="destructive"
              size="sm"
              disabled={!!deleting}
              onClick={() => handleDelete(confirmDel)}
              className="gap-2"
            >
              {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              মুছুন
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Categories Tab ────────────────────────────────────────
function CategoriesTab() {
  const [cats, setCats]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [saving, setSaving]       = useState(false)
  const [deleting, setDeleting]   = useState(null)
  const [editItem, setEditItem]   = useState(null)
  const [uploading, setUploading] = useState(false)
  const [form, setForm]           = useState({ name: '', image_url: '', sort_order: 0 })
  const [editForm, setEditForm]   = useState({ name: '', image_url: '', sort_order: 0 })

  const fetchCats = useCallback(() => {
    setLoading(true)
    api.adminGetCategories()
      .then(setCats)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchCats() }, [fetchCats])

  async function uploadImg(file, isEdit) {
    setUploading(true)
    try {
      const { url } = await api.uploadImage(file)
      isEdit
        ? setEditForm(prev => ({ ...prev, image_url: url }))
        : setForm(prev => ({ ...prev, image_url: url }))
    } catch (e) { setError(e.message) }
    finally { setUploading(false) }
  }

  async function handleAdd(e) {
    e.preventDefault(); setSaving(true)
    try {
      await api.adminAddCategory({ ...form, sort_order: parseInt(form.sort_order) || 0 })
      setForm({ name: '', image_url: '', sort_order: 0 })
      fetchCats()
    } catch (e) { setError(e.message) }
    finally { setSaving(false) }
  }

  async function handleUpdate(e) {
    e.preventDefault(); setSaving(true)
    try {
      await api.adminUpdateCategory(editItem.id, { ...editForm, sort_order: parseInt(editForm.sort_order) || 0 })
      setEditItem(null); fetchCats()
    } catch (e) { setError(e.message) }
    finally { setSaving(false) }
  }

  async function handleDelete(id) {
    setDeleting(id)
    try { await api.adminDeleteCategory(id); setCats(prev => prev.filter(c => c.id !== id)) }
    catch (e) { setError(e.message) }
    finally { setDeleting(null) }
  }

  function openEdit(cat) {
    setEditItem(cat)
    setEditForm({ name: cat.name, image_url: cat.image_url || '', sort_order: cat.sort_order || 0 })
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      {/* Add form */}
      <Card>
        <CardHeader><CardTitle className="text-base">নতুন ক্যাটাগরি যোগ করুন</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>ক্যাটাগরির নাম *</Label>
              <Input required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="যেমন: শার্ট, পাঞ্জাবি..." />
            </div>
            <div className="space-y-1.5">
              <Label>ক্রম (Sort Order)</Label>
              <Input type="number" min="0" value={form.sort_order} onChange={e => setForm(p => ({ ...p, sort_order: e.target.value }))} placeholder="0" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>ক্যাটাগরির ছবি</Label>
              <div className="flex items-center gap-4">
                <label className={`flex cursor-pointer items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:border-primary hover:text-primary transition-colors ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  ছবি আপলোড
                  <input type="file" accept="image/*" className="hidden"
                    onChange={e => e.target.files[0] && uploadImg(e.target.files[0], false)} />
                </label>
                {form.image_url && (
                  <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-border">
                    <img src={form.image_url} alt="" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => setForm(p => ({ ...p, image_url: '' }))}
                      className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-white">×</button>
                  </div>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={saving || uploading} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                ক্যাটাগরি যোগ করুন
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* List */}
      {cats.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">কোনো ক্যাটাগরি নেই।</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map(cat => (
            <div key={cat.id} className="flex items-center gap-3 rounded-xl border border-border bg-background p-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted border border-border">
                {cat.image_url
                  ? <img src={cat.image_url} alt={cat.name} className="h-full w-full object-cover" />
                  : <div className="flex h-full items-center justify-center"><LayoutGrid className="h-6 w-6 text-muted-foreground/30" /></div>
                }
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-foreground truncate">{cat.name}</p>
                <p className="text-[11px] text-muted-foreground">ক্রম: {cat.sort_order}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" onClick={() => openEdit(cat)}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"
                  disabled={deleting === cat.id} onClick={() => handleDelete(cat.id)}>
                  {deleting === cat.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editItem} onOpenChange={() => setEditItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>ক্যাটাগরি সম্পাদনা</DialogTitle></DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>নাম *</Label>
              <Input required value={editForm.name} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>ক্রম</Label>
              <Input type="number" min="0" value={editForm.sort_order} onChange={e => setEditForm(p => ({ ...p, sort_order: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>ছবি</Label>
              <div className="flex items-center gap-3">
                <label className={`flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:border-primary hover:text-primary transition-colors ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  ছবি পরিবর্তন
                  <input type="file" accept="image/*" className="hidden"
                    onChange={e => e.target.files[0] && uploadImg(e.target.files[0], true)} />
                </label>
                {editForm.image_url && (
                  <div className="relative h-14 w-14 overflow-hidden rounded-lg border border-border">
                    <img src={editForm.image_url} alt="" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => setEditForm(p => ({ ...p, image_url: '' }))}
                      className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] text-white">×</button>
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="outline">বাতিল</Button></DialogClose>
              <Button type="submit" disabled={saving || uploading} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} সংরক্ষণ করুন
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Coupons Tab ───────────────────────────────────────────
function CouponsTab() {
  const emptyForm = { code: '', discount_type: 'fixed', discount_value: '', min_order_amount: '0', max_uses: '', active: true, expires_at: '' }
  const [coupons, setCoupons]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const [saving, setSaving]     = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [editItem, setEditItem] = useState(null)
  const [form, setForm]         = useState(emptyForm)
  const [editForm, setEditForm] = useState(emptyForm)

  const fetchCoupons = useCallback(() => {
    setLoading(true)
    api.adminGetCoupons()
      .then(setCoupons)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchCoupons() }, [fetchCoupons])

  async function handleAdd(e) {
    e.preventDefault(); setSaving(true); setError(null)
    try {
      await api.adminAddCoupon(form)
      setForm(emptyForm)
      fetchCoupons()
    } catch (e) { setError(e.message) }
    finally { setSaving(false) }
  }

  async function handleUpdate(e) {
    e.preventDefault(); setSaving(true); setError(null)
    try {
      await api.adminUpdateCoupon(editItem.id, editForm)
      setEditItem(null); fetchCoupons()
    } catch (e) { setError(e.message) }
    finally { setSaving(false) }
  }

  async function handleDelete(id) {
    setDeleting(id)
    try { await api.adminDeleteCoupon(id); setCoupons(prev => prev.filter(c => c.id !== id)) }
    catch (e) { setError(e.message) }
    finally { setDeleting(null) }
  }

  function openEdit(c) {
    setEditItem(c)
    setEditForm({
      code: c.code, discount_type: c.discount_type, discount_value: c.discount_value,
      min_order_amount: c.min_order_amount, max_uses: c.max_uses ?? '', active: !!c.active,
      expires_at: c.expires_at ? c.expires_at.slice(0, 10) : '',
    })
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      {/* Add form */}
      <Card>
        <CardHeader><CardTitle className="text-base">নতুন কুপন যোগ করুন</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label>কুপন কোড *</Label>
              <Input required value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value }))} placeholder="যেমন: SAVE100" />
            </div>
            <div className="space-y-1.5">
              <Label>ছাড়ের ধরন</Label>
              <Select value={form.discount_type} onValueChange={v => setForm(p => ({ ...p, discount_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">নির্দিষ্ট টাকা</SelectItem>
                  <SelectItem value="percent">শতাংশ (%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>ছাড়ের পরিমাণ *</Label>
              <Input required type="number" min="0" value={form.discount_value} onChange={e => setForm(p => ({ ...p, discount_value: e.target.value }))} placeholder={form.discount_type === 'percent' ? '10' : '100'} />
            </div>
            <div className="space-y-1.5">
              <Label>সর্বনিম্ন অর্ডার</Label>
              <Input type="number" min="0" value={form.min_order_amount} onChange={e => setForm(p => ({ ...p, min_order_amount: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>সর্বোচ্চ ব্যবহার (ঐচ্ছিক)</Label>
              <Input type="number" min="1" value={form.max_uses} onChange={e => setForm(p => ({ ...p, max_uses: e.target.value }))} placeholder="সীমাহীন" />
            </div>
            <div className="space-y-1.5">
              <Label>মেয়াদ শেষ (ঐচ্ছিক)</Label>
              <Input type="date" value={form.expires_at} onChange={e => setForm(p => ({ ...p, expires_at: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
              <Switch checked={form.active} onCheckedChange={v => setForm(p => ({ ...p, active: v }))} />
              <Label>সক্রিয়</Label>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Button type="submit" disabled={saving} className="gap-2">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                কুপন যোগ করুন
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* List */}
      {coupons.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">কোনো কুপন নেই।</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>কোড</TableHead>
                <TableHead>ছাড়</TableHead>
                <TableHead>সর্বনিম্ন অর্ডার</TableHead>
                <TableHead>ব্যবহার</TableHead>
                <TableHead>মেয়াদ</TableHead>
                <TableHead>অবস্থা</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.map(c => (
                <TableRow key={c.id}>
                  <TableCell className="font-semibold">{c.code}</TableCell>
                  <TableCell>{c.discount_type === 'percent' ? `${c.discount_value}%` : formatPrice(c.discount_value)}</TableCell>
                  <TableCell>{formatPrice(c.min_order_amount)}</TableCell>
                  <TableCell>{c.used_count}{c.max_uses != null ? ` / ${c.max_uses}` : ''}</TableCell>
                  <TableCell>{c.expires_at ? c.expires_at.slice(0, 10) : '—'}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${c.active ? 'bg-green-100 text-green-800 border-green-300' : 'bg-slate-100 text-slate-600 border-slate-300'}`}>
                      {c.active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"
                      disabled={deleting === c.id} onClick={() => handleDelete(c.id)}>
                      {deleting === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editItem} onOpenChange={() => setEditItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>কুপন সম্পাদনা</DialogTitle></DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>কোড *</Label>
              <Input required value={editForm.code} onChange={e => setEditForm(p => ({ ...p, code: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>ছাড়ের ধরন</Label>
              <Select value={editForm.discount_type} onValueChange={v => setEditForm(p => ({ ...p, discount_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed">নির্দিষ্ট টাকা</SelectItem>
                  <SelectItem value="percent">শতাংশ (%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>ছাড়ের পরিমাণ *</Label>
              <Input required type="number" min="0" value={editForm.discount_value} onChange={e => setEditForm(p => ({ ...p, discount_value: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>সর্বনিম্ন অর্ডার</Label>
              <Input type="number" min="0" value={editForm.min_order_amount} onChange={e => setEditForm(p => ({ ...p, min_order_amount: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>সর্বোচ্চ ব্যবহার (ঐচ্ছিক)</Label>
              <Input type="number" min="1" value={editForm.max_uses} onChange={e => setEditForm(p => ({ ...p, max_uses: e.target.value }))} placeholder="সীমাহীন" />
            </div>
            <div className="space-y-1.5">
              <Label>মেয়াদ শেষ (ঐচ্ছিক)</Label>
              <Input type="date" value={editForm.expires_at} onChange={e => setEditForm(p => ({ ...p, expires_at: e.target.value }))} />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={editForm.active} onCheckedChange={v => setEditForm(p => ({ ...p, active: v }))} />
              <Label>সক্রিয়</Label>
            </div>
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="outline">বাতিল</Button></DialogClose>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} সংরক্ষণ করুন
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Overview Section ──────────────────────────────────────
function OverviewSection() {
  const [orders, setOrders]     = useState([])
  const [products, setProducts] = useState([])
  const [settings, setSettings] = useState({})
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([api.getOrders(), api.getProducts(), api.getSettings()])
      .then(([o, p, s]) => { setOrders(o); setProducts(p); setSettings(s) })
      .finally(() => setLoading(false))
  }, [])

  const totalRevenue    = orders.reduce((s, o) => s + parseFloat(o.total || 0), 0)
  const pending         = orders.filter(o => o.status === 'pending').length
  const lowStockThreshold = parseInt(settings.low_stock_threshold || '10', 10)
  const lowStockProducts  = products.filter(p => Number(p.stock) <= lowStockThreshold)

  // Real revenue/order series — last 7 calendar months, from actual orders
  const monthlyData = useMemo(() => {
    const now     = new Date()
    const buckets = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      buckets.push({ key: `${d.getFullYear()}-${d.getMonth()}`, month: MONTH_LABELS_BN[d.getMonth()], revenue: 0, orders: 0 })
    }
    const byKey = Object.fromEntries(buckets.map(b => [b.key, b]))
    orders.forEach(o => {
      const d   = new Date(o.created_at)
      const key = `${d.getFullYear()}-${d.getMonth()}`
      if (byKey[key]) {
        byKey[key].revenue += parseFloat(o.total || 0)
        byKey[key].orders  += 1
      }
    })
    return buckets
  }, [orders])

  // Product-wise units sold + revenue, derived from every order's line items
  const productSales = useMemo(() => {
    const map = {}
    orders.forEach(o => {
      (o.items || []).forEach(item => {
        const pid = item.product_id
        if (!map[pid]) map[pid] = { product_id: pid, product_name: item.product_name, qty: 0, revenue: 0 }
        map[pid].qty     += item.quantity
        map[pid].revenue += item.quantity * parseFloat(item.price || 0)
      })
    })
    return Object.values(map).sort((a, b) => b.revenue - a.revenue)
  }, [orders])

  const [productFilter, setProductFilter] = useState('')
  const filteredProductSales = productFilter
    ? productSales.filter(p => String(p.product_id) === productFilter)
    : productSales

  // Real month-over-month growth — current bucket vs. the one right before it.
  // Null (not 0%) when there's no previous-month data to compare against, so the
  // UI can hide the trend line entirely instead of showing a misleading number.
  function pctTrend(curr, prev) {
    if (!prev) return null
    const diff = ((curr - prev) / prev) * 100
    return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`
  }
  const currentMonth  = monthlyData[monthlyData.length - 1]
  const previousMonth = monthlyData[monthlyData.length - 2]
  const revenueTrend  = pctTrend(currentMonth.revenue, previousMonth.revenue)
  const ordersTrend   = pctTrend(currentMonth.orders, previousMonth.orders)

  const stats = [
    { label: 'মোট রেভিনিউ',   value: formatPrice(totalRevenue), icon: DollarSign, color: 'bg-emerald-100 text-emerald-600', trend: revenueTrend },
    { label: 'মোট অর্ডার',    value: orders.length,             icon: ShoppingCart, color: 'bg-blue-100 text-blue-600',     trend: ordersTrend  },
    { label: 'পণ্যের সংখ্যা', value: products.length,           icon: Package,      color: 'bg-orange-100 text-orange-600', trend: null     },
    { label: 'পেন্ডিং',       value: pending,                   icon: Clock,        color: 'bg-yellow-100 text-yellow-600', trend: null     },
    { label: 'লো স্টক পণ্য',  value: lowStockProducts.length,   icon: AlertTriangle, color: 'bg-red-100 text-red-600',      trend: null     },
  ]

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map(s => (
          <Card key={s.label} className="border border-border">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                  <p className="mt-1.5 text-2xl font-black text-foreground">{s.value}</p>
                  {s.trend && (
                    <p className={`mt-1 flex items-center gap-1 text-[11px] font-semibold ${s.trend.startsWith('-') ? 'text-red-600' : 'text-emerald-600'}`}>
                      {s.trend.startsWith('-') ? <ArrowDownRight className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
                      {s.trend} এই মাসে
                    </p>
                  )}
                </div>
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.color}`}>
                  <s.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        {/* Revenue area chart */}
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">রেভিনিউ ওভারভিউ</CardTitle>
              <span className="text-xs text-muted-foreground">গত ৭ মাস</span>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthlyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `৳${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={v => formatPrice(v)} labelStyle={{ fontSize: 12 }} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" stroke="#ef4444" strokeWidth={2} fill="url(#revGrad)" dot={false} activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Orders bar chart */}
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">অর্ডার সংখ্যা</CardTitle>
              <span className="text-xs text-muted-foreground">মাসওয়ারি</span>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthlyData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="orders" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Product-wise sales */}
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-sm font-semibold">প্রোডাক্ট অনুযায়ী বিক্রয়</CardTitle>
            <Select
              value={productFilter || 'all'}
              onValueChange={v => setProductFilter(v === 'all' ? '' : v)}
            >
              <SelectTrigger className="h-8 w-auto gap-1.5 px-2 text-xs shadow-sm [&>svg]:h-3.5 [&>svg]:w-3.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all">সব পণ্য</SelectItem>
                {products.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredProductSales.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">কোনো বিক্রয় ডেটা নেই।</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>পণ্য</TableHead>
                  <TableHead>বিক্রিত পরিমাণ</TableHead>
                  <TableHead>রেভিনিউ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProductSales.slice(0, 10).map(p => (
                  <TableRow key={p.product_id}>
                    <TableCell className="font-medium text-sm">{p.product_name}</TableCell>
                    <TableCell className="text-sm">{p.qty}</TableCell>
                    <TableCell className="font-semibold text-primary text-sm">{formatPrice(p.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Recent orders */}
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold">সাম্প্রতিক অর্ডার</CardTitle>
            <span className="text-xs text-muted-foreground">সর্বশেষ {Math.min(5, orders.length)}টি</span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {orders.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">কোনো অর্ডার নেই।</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>গ্রাহক</TableHead>
                  <TableHead>মোট</TableHead>
                  <TableHead>স্ট্যাটাস</TableHead>
                  <TableHead>তারিখ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.slice(0, 5).map(o => (
                  <TableRow key={o.id}>
                    <TableCell className="text-muted-foreground text-xs">{o.id}</TableCell>
                    <TableCell className="font-medium text-sm">{o.customer_name}</TableCell>
                    <TableCell className="font-semibold text-primary text-sm">{formatPrice(o.total)}</TableCell>
                    <TableCell>
                      {(() => {
                        const S = { pending:'bg-yellow-100 text-yellow-800', confirmed:'bg-blue-100 text-blue-800', packing:'bg-violet-100 text-violet-800', warehouse:'bg-indigo-100 text-indigo-800', courier:'bg-cyan-100 text-cyan-800', delivered:'bg-green-100 text-green-800', cancelled:'bg-red-100 text-red-800', refunded:'bg-orange-100 text-orange-800', returned:'bg-slate-100 text-slate-700', fraud:'bg-rose-100 text-rose-900' }
                        const L = { pending:'পেন্ডিং', confirmed:'কনফার্মড', packing:'প্যাকিং', warehouse:'গুদামে', courier:'কুরিয়ারে', delivered:'ডেলিভারড', cancelled:'বাতিল', refunded:'রিফান্ড', returned:'ফেরত', fraud:'ফ্রড' }
                        return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${S[o.status] || 'bg-muted text-muted-foreground'}`}>{L[o.status] || o.status}</span>
                      })()}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(o.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ── Sales Popup Tab ───────────────────────────────────────
function SalesPopupTab() {
  const [settings, setSettings] = useState({
    sales_popup_enabled:          '0',
    sales_popup_template:         '{customer} সম্প্রতি {product} কিনেছেন',
    sales_popup_interval_seconds: '10',
    sales_popup_display_seconds:  '6',
    sales_popup_lookback_hours:   '720',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    api.getSettings()
      .then(data => setSettings(prev => ({ ...prev, ...data })))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function handleChange(e) {
    setSettings(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      await api.saveSettings(settings)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">সাম্প্রতিক সেলস নোটিফিকেশন</CardTitle></CardHeader>
      <CardContent>
        {error   && <Alert variant="destructive" className="mb-4"><AlertDescription>{error}</AlertDescription></Alert>}
        {success && <Alert className="mb-4 border-green-200 bg-green-50 text-green-800"><AlertDescription>সেটিংস সফলভাবে সংরক্ষিত হয়েছে।</AlertDescription></Alert>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">বিজ্ঞপ্তি সক্রিয়</p>
              <p className="text-xs text-muted-foreground">সাইটের সব পাবলিক পেজে সাম্প্রতিক বিক্রয় দেখানো চালু/বন্ধ করুন</p>
            </div>
            <Switch
              checked={settings.sales_popup_enabled === '1'}
              onCheckedChange={checked =>
                setSettings(prev => ({ ...prev, sales_popup_enabled: checked ? '1' : '0' }))
              }
            />
          </div>

          <Separator />

          <div className="space-y-1.5">
            <Label htmlFor="sales_popup_template">টেমপ্লেট টেক্সট</Label>
            <Input
              id="sales_popup_template"
              name="sales_popup_template"
              value={settings.sales_popup_template}
              onChange={handleChange}
              placeholder="{customer} সম্প্রতি {product} কিনেছেন"
            />
            <p className="text-xs text-muted-foreground">
              <code className="rounded bg-muted px-1">{'{customer}'}</code> = গ্রাহকের নাম, <code className="rounded bg-muted px-1">{'{product}'}</code> = পণ্যের নাম
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="sales_popup_interval_seconds">দুইটি বিজ্ঞপ্তির ব্যবধান (সেকেন্ড)</Label>
              <Input
                id="sales_popup_interval_seconds"
                name="sales_popup_interval_seconds"
                type="number"
                min="3"
                value={settings.sales_popup_interval_seconds}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sales_popup_display_seconds">প্রদর্শনের সময়কাল (সেকেন্ড)</Label>
              <Input
                id="sales_popup_display_seconds"
                name="sales_popup_display_seconds"
                type="number"
                min="2"
                value={settings.sales_popup_display_seconds}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sales_popup_lookback_hours">কতক্ষণ আগের অর্ডার দেখাবে (ঘণ্টা)</Label>
              <Input
                id="sales_popup_lookback_hours"
                name="sales_popup_lookback_hours"
                type="number"
                min="1"
                value={settings.sales_popup_lookback_hours}
                onChange={handleChange}
              />
            </div>
          </div>

          <Button type="submit" disabled={saving} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            সেটিংস সংরক্ষণ করুন
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

// ── Customers Tab ─────────────────────────────────────────
const CUSTOMER_CSV_COLS = [
  { key: 'customer_name',  label: 'নাম' },
  { key: 'customer_phone', label: 'ফোন' },
  { key: 'customer_email', label: 'ইমেইল' },
  { key: 'address',        label: 'ঠিকানা' },
  { key: 'order_count',    label: 'অর্ডার সংখ্যা' },
  { key: 'total_spent',    label: 'মোট কেনাকাটা (টাকা)' },
  { key: 'first_order_at', label: 'প্রথম অর্ডার' },
  { key: 'last_order_at',  label: 'শেষ অর্ডার' },
]

function CustomersTab() {
  const { isAdmin }               = useAuth()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [query, setQuery]         = useState('')

  useEffect(() => {
    api.adminGetCustomers()
      .then(setCustomers)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = query.trim()
    ? customers.filter(c =>
        c.customer_name?.toLowerCase().includes(query.toLowerCase()) ||
        c.customer_phone?.includes(query) ||
        c.customer_email?.toLowerCase().includes(query.toLowerCase())
      )
    : customers

  const totalRevenue = customers.reduce((s, c) => s + parseFloat(c.total_spent || 0), 0)

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <div className="space-y-5">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">কাস্টমার লিস্ট</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {customers.length} জন গ্রাহক · মোট বিক্রয় {formatPrice(totalRevenue)}
          </p>
        </div>
        {isAdmin && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => downloadCsv(
              filtered.map(c => ({ ...c, total_spent: parseFloat(c.total_spent || 0).toFixed(2) })),
              `customers-${new Date().toISOString().slice(0,10)}.csv`,
              CUSTOMER_CSV_COLS
            )}
          >
            <Download className="h-4 w-4" />
            CSV এক্সপোর্ট {filtered.length !== customers.length && `(${filtered.length})`}
          </Button>
        )}
      </div>

      {/* KPI cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'মোট গ্রাহক',    value: customers.length,                                icon: Users,         color: 'text-blue-600'  },
          { label: 'মোট অর্ডার',    value: customers.reduce((s,c) => s + parseInt(c.order_count), 0), icon: ShoppingCart, color: 'text-violet-600' },
          { label: 'মোট বিক্রয়',   value: formatPrice(totalRevenue),                       icon: DollarSign,    color: 'text-green-600'  },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-xl font-bold text-foreground">{value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="নাম, ফোন বা ইমেইল দিয়ে খুঁজুন..."
          className="w-full rounded-md border border-border bg-background pl-9 pr-4 py-2 text-sm outline-none focus:border-primary transition-colors"
        />
      </div>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs font-semibold">নাম</TableHead>
                <TableHead className="text-xs font-semibold">ফোন</TableHead>
                <TableHead className="text-xs font-semibold hidden md:table-cell">ইমেইল</TableHead>
                <TableHead className="text-xs font-semibold hidden lg:table-cell">ঠিকানা</TableHead>
                <TableHead className="text-xs font-semibold text-center">অর্ডার</TableHead>
                <TableHead className="text-xs font-semibold text-right">মোট কেনাকাটা</TableHead>
                <TableHead className="text-xs font-semibold hidden sm:table-cell">শেষ অর্ডার</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                    কোনো গ্রাহক পাওয়া যায়নি।
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((c, i) => (
                <TableRow key={i} className="hover:bg-muted/20 transition-colors">
                  <TableCell className="font-medium text-sm">{c.customer_name}</TableCell>
                  <TableCell>
                    <a href={`tel:${c.customer_phone}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                      <Phone className="h-3 w-3 shrink-0" />
                      {c.customer_phone}
                    </a>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground hidden md:table-cell">
                    {c.customer_email
                      ? <a href={`mailto:${c.customer_email}`} className="flex items-center gap-1 hover:text-primary transition-colors"><Mail className="h-3 w-3" />{c.customer_email}</a>
                      : <span className="text-muted-foreground/40">—</span>
                    }
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground hidden lg:table-cell max-w-[180px]">
                    <span className="flex items-start gap-1 truncate" title={c.address}>
                      <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                      <span className="truncate">{c.address}</span>
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex items-center justify-center h-6 min-w-6 rounded-full bg-primary/10 text-primary text-xs font-semibold px-2">
                      {c.order_count}
                    </span>
                  </TableCell>
                  <TableCell className="text-right text-sm font-medium">
                    {formatPrice(parseFloat(c.total_spent || 0))}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground hidden sm:table-cell whitespace-nowrap">
                    {formatDate(c.last_order_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  )
}

// ── Blog Tab ──────────────────────────────────────────────
function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
}

const EMPTY_POST = { title: '', slug: '', excerpt: '', content: '', cover_image: '', category: '', read_time: '', published: false }

function BlogTab() {
  const [posts, setPosts]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [mode, setMode]             = useState('list') // 'list' | 'new' | 'edit'
  const [editing, setEditing]       = useState(null)
  const [form, setForm]             = useState(EMPTY_POST)
  const [saving, setSaving]         = useState(false)
  const [deleting, setDeleting]     = useState(null)
  const [confirmId, setConfirmId]   = useState(null)
  const [error, setError]           = useState(null)
  const [uploading, setUploading]   = useState(false)

  function fetchPosts() {
    setLoading(true); setError(null)
    api.adminGetBlogPosts()
      .then(setPosts)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchPosts() }, [])

  function openNew() {
    setForm(EMPTY_POST); setEditing(null); setError(null); setMode('new')
  }

  function openEdit(post) {
    setForm({
      title:       post.title,
      slug:        post.slug,
      excerpt:     post.excerpt     || '',
      content:     post.content     || '',
      cover_image: post.cover_image || '',
      category:    post.category    || '',
      read_time:   post.read_time   || '',
      published:   !!parseInt(post.published),
    })
    setEditing(post); setError(null); setMode('edit')
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target
    setForm(prev => {
      const next = { ...prev, [name]: type === 'checkbox' ? checked : value }
      if (name === 'title' && mode === 'new') next.slug = slugify(value)
      return next
    })
  }

  async function handleCoverUpload(file) {
    setUploading(true); setError(null)
    try {
      const { url } = await api.uploadImage(file)
      setForm(prev => ({ ...prev, cover_image: url }))
    } catch (err) { setError(err.message) }
    finally { setUploading(false) }
  }

  async function handleSave(e) {
    e.preventDefault(); setSaving(true); setError(null)
    try {
      if (mode === 'new') {
        await api.adminCreateBlogPost(form)
      } else {
        await api.adminUpdateBlogPost(editing.id, form)
      }
      fetchPosts(); setMode('list')
    } catch (err) { setError(err.message) }
    finally { setSaving(false) }
  }

  async function handleDelete() {
    if (!confirmId) return
    setDeleting(confirmId); setConfirmId(null)
    try {
      await api.adminDeleteBlogPost(confirmId)
      setPosts(prev => prev.filter(p => p.id !== confirmId))
    } catch (err) { setError(err.message) }
    finally { setDeleting(null) }
  }

  async function togglePublish(post) {
    try {
      await api.adminUpdateBlogPost(post.id, { published: !parseInt(post.published) })
      setPosts(prev => prev.map(p => p.id === post.id ? { ...p, published: post.published ? 0 : 1 } : p))
    } catch (err) { setError(err.message) }
  }

  // ── Form view ──
  if (mode === 'new' || mode === 'edit') {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setMode('list')} className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
            ← ফিরে যান
          </button>
          <h2 className="text-base font-semibold">{mode === 'new' ? 'নতুন পোস্ট' : 'পোস্ট সম্পাদনা'}</h2>
        </div>

        {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>শিরোনাম *</Label>
              <Input name="title" required value={form.title} onChange={handleChange} placeholder="পোস্টের শিরোনাম" />
            </div>

            <div className="space-y-1.5">
              <Label>স্লাগ *</Label>
              <Input name="slug" required value={form.slug} onChange={handleChange} placeholder="post-slug" className="font-mono text-sm" />
            </div>

            <div className="space-y-1.5">
              <Label>ক্যাটাগরি</Label>
              <Input name="category" value={form.category} onChange={handleChange} placeholder="ফ্যাশন, টিপস, যত্ন..." />
            </div>

            <div className="space-y-1.5">
              <Label>পড়ার সময়</Label>
              <Input name="read_time" value={form.read_time} onChange={handleChange} placeholder="৫ মিনিট" />
            </div>

            <div className="space-y-1.5 flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={form.published}
                  onCheckedChange={v => setForm(prev => ({ ...prev, published: v }))}
                />
                <span className="text-sm font-medium">{form.published ? 'প্রকাশিত' : 'ড্রাফট'}</span>
              </label>
            </div>

            {/* Cover image upload */}
            <div className="space-y-2 sm:col-span-2">
              <Label>কভার ছবি</Label>
              <div className="flex items-center gap-3">
                <Button type="button" variant="outline" size="sm" className="gap-2"
                  disabled={uploading} onClick={() => document.getElementById('blog-cover-input').click()}>
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  ছবি আপলোড
                </Button>
                <input id="blog-cover-input" type="file" accept="image/*" className="hidden"
                  onChange={e => e.target.files[0] && handleCoverUpload(e.target.files[0])} />
                {form.cover_image && (
                  <Button type="button" variant="ghost" size="sm" className="text-destructive"
                    onClick={() => setForm(prev => ({ ...prev, cover_image: '' }))}>
                    সরিয়ে দিন
                  </Button>
                )}
              </div>
              {form.cover_image && (
                <img src={form.cover_image} alt="cover" className="mt-2 h-36 rounded-lg object-cover border border-border" />
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>সারসংক্ষেপ</Label>
              <Textarea name="excerpt" value={form.excerpt} onChange={handleChange} rows={2} placeholder="পোস্টের সংক্ষিপ্ত বিবরণ..." />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>বিষয়বস্তু</Label>
              <RichEditor
                content={form.content}
                onChange={html => setForm(prev => ({ ...prev, content: html }))}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={saving || uploading} className="gap-2">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === 'new' ? 'পোস্ট প্রকাশ করুন' : 'পরিবর্তন সংরক্ষণ'}
            </Button>
            <Button type="button" variant="outline" onClick={() => setMode('list')}>বাতিল</Button>
          </div>
        </form>
      </div>
    )
  }

  // ── List view ──
  return (
    <div className="space-y-5">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">মোট {posts.length}টি পোস্ট</p>
        <Button onClick={openNew} className="gap-2" size="sm">
          <Plus className="h-4 w-4" />
          নতুন পোস্ট
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
      ) : posts.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">কোনো পোস্ট নেই। নতুন পোস্ট তৈরি করুন।</p>
      ) : (
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">কভার</TableHead>
                <TableHead>শিরোনাম</TableHead>
                <TableHead className="hidden sm:table-cell">ক্যাটাগরি</TableHead>
                <TableHead>স্ট্যাটাস</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map(post => (
                <TableRow key={post.id}>
                  <TableCell>
                    {post.cover_image
                      ? <img src={post.cover_image} alt={post.title} className="h-12 w-16 rounded object-cover border border-border" />
                      : <div className="h-12 w-16 rounded bg-muted flex items-center justify-center border border-border">
                          <Newspaper className="h-5 w-5 text-muted-foreground/40" />
                        </div>
                    }
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-sm line-clamp-1">{post.title}</p>
                    <p className="text-xs text-muted-foreground font-mono">{post.slug}</p>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                    {post.category || '—'}
                  </TableCell>
                  <TableCell>
                    <button
                      onClick={() => togglePublish(post)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border transition-colors ${parseInt(post.published) ? 'bg-green-100 text-green-800 border-green-300' : 'bg-muted text-muted-foreground border-border'}`}
                    >
                      {parseInt(post.published) ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      {parseInt(post.published) ? 'প্রকাশিত' : 'ড্রাফট'}
                    </button>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(post)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"
                        disabled={deleting === post.id} onClick={() => setConfirmId(post.id)}>
                        {deleting === post.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>পোস্ট মুছবেন?</DialogTitle>
            <DialogDescription>এই ব্লগ পোস্টটি চিরতরে মুছে ফেলা হবে।</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button variant="destructive" onClick={handleDelete}>হ্যাঁ, মুছুন</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Moderators Tab ────────────────────────────────────────
function ModeratorsTab() {
  const [mods, setMods]           = useState([])
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [deleting, setDeleting]   = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [error, setError]         = useState(null)
  const [success, setSuccess]     = useState(false)
  const [form, setForm]           = useState({ username: '', password: '' })

  function fetchMods() {
    setLoading(true); setError(null)
    api.adminGetModerators()
      .then(setMods)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchMods() }, [])

  async function handleAdd(e) {
    e.preventDefault(); setSaving(true); setError(null)
    try {
      await api.adminCreateModerator(form)
      setForm({ username: '', password: '' })
      setSuccess(true); setTimeout(() => setSuccess(false), 3000)
      fetchMods()
    } catch (err) { setError(err.message) }
    finally { setSaving(false) }
  }

  async function handleDelete() {
    if (!confirmId) return
    setDeleting(confirmId); setConfirmId(null)
    try {
      await api.adminDeleteModerator(confirmId)
      setMods(prev => prev.filter(m => m.id !== confirmId))
    } catch (err) { setError(err.message) }
    finally { setDeleting(null) }
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {success && <Alert className="border-green-300 bg-green-50 text-green-800"><AlertDescription>মডারেটর যোগ হয়েছে!</AlertDescription></Alert>}

      {/* Add moderator form */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">নতুন মডারেটর যোগ করুন</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="space-y-1.5 flex-1">
              <Label>ইউজারনেম</Label>
              <Input
                required value={form.username} placeholder="ইউজারনেম"
                onChange={e => setForm(p => ({ ...p, username: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5 flex-1">
              <Label>পাসওয়ার্ড <span className="text-muted-foreground font-normal text-xs">(কমপক্ষে ৬ অক্ষর)</span></Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  required type="password" value={form.password} placeholder="পাসওয়ার্ড"
                  className="pl-9"
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                />
              </div>
            </div>
            <Button type="submit" disabled={saving} className="gap-2 shrink-0">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              যোগ করুন
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Moderator list */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">মডারেটর তালিকা ({mods.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {mods.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">কোনো মডারেটর নেই।</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ইউজারনেম</TableHead>
                  <TableHead>রোল</TableHead>
                  <TableHead>যোগ দেওয়ার তারিখ</TableHead>
                  <TableHead className="text-right">অ্যাকশন</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mods.map(m => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.username}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 text-xs font-semibold">
                        <Shield className="h-3 w-3" /> মডারেটর
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(m.created_at)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost" size="icon"
                        className="text-destructive hover:text-destructive"
                        disabled={deleting === m.id}
                        onClick={() => setConfirmId(m.id)}
                      >
                        {deleting === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>মডারেটর মুছবেন?</DialogTitle>
            <DialogDescription>এই মডারেটরের অ্যাকাউন্ট মুছে ফেলা হবে। তারা আর লগইন করতে পারবেন না।</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button variant="destructive" onClick={handleDelete}>হ্যাঁ, মুছুন</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Audit Log Tab ─────────────────────────────────────────
const AUDIT_ENTITY_LABELS = {
  order: 'অর্ডার', product: 'পণ্য', settings: 'সেটিংস', coupon: 'কুপন', moderator: 'মডারেটর',
}

function AuditLogTab() {
  const [entries, setEntries]   = useState([])
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(1)
  const [entityType, setEntityType] = useState('')
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const pageSize = 25

  useEffect(() => {
    setLoading(true); setError(null)
    api.getAuditLog({ page, page_size: pageSize, entity_type: entityType || undefined })
      .then(res => { setEntries(res.items); setTotal(res.total) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [page, entityType])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  function formatDetails(details) {
    if (!details) return '—'
    try {
      const d = JSON.parse(details)
      return Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join(' · ')
    } catch { return details }
  }

  return (
    <div className="space-y-4">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">মোট {total}টি এন্ট্রি</p>
        <select
          value={entityType}
          onChange={e => { setEntityType(e.target.value); setPage(1) }}
          className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
        >
          <option value="">সব ধরনের</option>
          {Object.entries(AUDIT_ENTITY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>
      ) : entries.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">কোনো এন্ট্রি নেই।</p>
      ) : (
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>সময়</TableHead>
                <TableHead>অ্যাডমিন</TableHead>
                <TableHead>অ্যাকশন</TableHead>
                <TableHead>বিষয়</TableHead>
                <TableHead>বিস্তারিত</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map(e => (
                <TableRow key={e.id}>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(e.created_at)}</TableCell>
                  <TableCell className="font-medium">{e.username}</TableCell>
                  <TableCell className="font-mono text-xs">{e.action}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {AUDIT_ENTITY_LABELS[e.entity_type] || e.entity_type}{e.entity_id ? ` #${e.entity_id}` : ''}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-xs truncate" title={formatDetails(e.details)}>
                    {formatDetails(e.details)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>আগে</Button>
          <span className="text-xs text-muted-foreground">{page} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>পরে</Button>
        </div>
      )}
    </div>
  )
}

// ── Reports Tab ───────────────────────────────────────────
function toDateInputValue(d) { return d.toISOString().slice(0, 10) }

function ReportsTab() {
  const [orders, setOrders]     = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)

  const today = new Date()
  const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate())
  const [dateFrom, setDateFrom] = useState(toDateInputValue(monthAgo))
  const [dateTo, setDateTo]     = useState(toDateInputValue(today))

  useEffect(() => {
    setLoading(true); setError(null)
    Promise.all([api.getOrders(), api.adminGetProducts()])
      .then(([o, p]) => { setOrders(o); setProducts(p) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const costByProductId = useMemo(() => {
    const map = {}
    products.forEach(p => { map[p.id] = parseFloat(p.cost_price || 0) })
    return map
  }, [products])

  const filteredOrders = useMemo(() => {
    const from = dateFrom ? new Date(dateFrom + 'T00:00:00') : null
    const to   = dateTo   ? new Date(dateTo   + 'T23:59:59') : null
    return orders.filter(o => {
      const d = new Date(o.created_at)
      return (!from || d >= from) && (!to || d <= to)
    })
  }, [orders, dateFrom, dateTo])

  const revenue    = filteredOrders.reduce((s, o) => s + parseFloat(o.total || 0), 0)
  const orderCount = filteredOrders.length
  const aov        = orderCount > 0 ? revenue / orderCount : 0

  // Per-product breakdown — units, revenue, cost, margin, from line items of
  // orders in range. Uses product-level cost_price only (variant-level cost
  // overrides aren't rolled into this aggregate report).
  const productBreakdown = useMemo(() => {
    const map = {}
    filteredOrders.forEach(o => {
      (o.items || []).forEach(item => {
        const pid = item.product_id
        if (!map[pid]) map[pid] = { product_id: pid, product_name: item.product_name, qty: 0, revenue: 0, cost: 0 }
        const lineRevenue = item.quantity * parseFloat(item.price || 0)
        const lineCost    = item.quantity * (costByProductId[pid] ?? 0)
        map[pid].qty     += item.quantity
        map[pid].revenue += lineRevenue
        map[pid].cost    += lineCost
      })
    })
    return Object.values(map)
      .map(p => ({ ...p, margin: p.revenue - p.cost }))
      .sort((a, b) => b.revenue - a.revenue)
  }, [filteredOrders, costByProductId])

  const totalMargin = productBreakdown.reduce((s, p) => s + p.margin, 0)

  function handleExport() {
    const summaryRow = {
      product_name: `সময়কাল: ${dateFrom} — ${dateTo} · মোট রেভিনিউ: ${revenue.toFixed(2)} · মোট অর্ডার: ${orderCount} · গড় অর্ডার মূল্য: ${aov.toFixed(2)} · মোট মার্জিন: ${totalMargin.toFixed(2)}`,
      qty: '', revenue: '', cost: '', margin: '',
    }
    downloadCsv(
      [...productBreakdown, summaryRow],
      `sales-report-${dateFrom}-to-${dateTo}.csv`,
      [
        { key: 'product_name', label: 'পণ্য' },
        { key: 'qty',          label: 'বিক্রিত সংখ্যা' },
        { key: 'revenue',      label: 'রেভিনিউ' },
        { key: 'cost',         label: 'খরচ' },
        { key: 'margin',       label: 'মার্জিন' },
      ]
    )
  }

  if (loading) return <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>

  return (
    <div className="space-y-6">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      {/* Filters */}
      <div className="flex items-end gap-3 flex-wrap">
        <div className="space-y-1.5">
          <Label className="text-xs">শুরুর তারিখ</Label>
          <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="h-9" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">শেষের তারিখ</Label>
          <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="h-9" />
        </div>
        <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5">
          <Download className="h-3.5 w-3.5" />CSV এক্সপোর্ট
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'রেভিনিউ',        value: formatPrice(revenue),   icon: DollarSign,  color: 'bg-emerald-100 text-emerald-600' },
          { label: 'অর্ডার সংখ্যা',   value: orderCount,             icon: ShoppingCart, color: 'bg-blue-100 text-blue-600'     },
          { label: 'গড় অর্ডার মূল্য', value: formatPrice(aov),      icon: TrendingUp,  color: 'bg-violet-100 text-violet-600' },
          { label: 'মোট মার্জিন',     value: formatPrice(totalMargin), icon: DollarSign, color: 'bg-orange-100 text-orange-600' },
        ].map(s => (
          <Card key={s.label} className="border border-border">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                  <p className="mt-1.5 text-xl font-black text-foreground">{s.value}</p>
                </div>
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.color}`}>
                  <s.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Per-product breakdown */}
      <div>
        <p className="text-sm font-semibold text-foreground mb-2">পণ্য অনুযায়ী বিশ্লেষণ</p>
        {productBreakdown.length === 0 ? (
          <p className="text-center py-10 text-muted-foreground">এই সময়কালে কোনো বিক্রি নেই।</p>
        ) : (
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>পণ্য</TableHead>
                  <TableHead>বিক্রিত সংখ্যা</TableHead>
                  <TableHead>রেভিনিউ</TableHead>
                  <TableHead>খরচ</TableHead>
                  <TableHead>মার্জিন</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productBreakdown.map(p => (
                  <TableRow key={p.product_id}>
                    <TableCell className="font-medium">{p.product_name}</TableCell>
                    <TableCell>{p.qty}</TableCell>
                    <TableCell>{formatPrice(p.revenue)}</TableCell>
                    <TableCell className="text-muted-foreground">{formatPrice(p.cost)}</TableCell>
                    <TableCell className={p.margin >= 0 ? 'text-emerald-600 font-medium' : 'text-destructive font-medium'}>{formatPrice(p.margin)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Sliders Tab ───────────────────────────────────────────
function SliderGroup({ title, hint, items, type, itemLabel, showLink, onAdd, onMove, onDelete, onUpdateLink }) {
  const [saving, setSaving]         = useState(false)
  const [error, setError]           = useState(null)
  const [showForm, setShowForm]     = useState(false)
  const [imageFile, setImageFile]   = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [videoUrl, setVideoUrl]     = useState('')
  const [targetUrl, setTargetUrl]   = useState('')
  const [uploading, setUploading]   = useState(false)
  const [confirmId, setConfirmId]   = useState(null)
  const [editingLinkId, setEditingLinkId] = useState(null)
  const [linkDraft, setLinkDraft]   = useState('')
  const fileRef = useRef(null)

  function handleFileChange(e) {
    const f = e.target.files?.[0]
    if (!f) return
    setImageFile(f)
    setImagePreview(URL.createObjectURL(f))
  }

  async function handleAdd(e) {
    e.preventDefault()
    if (!imageFile) return
    setSaving(true); setUploading(true); setError(null)
    try {
      const { url } = await api.uploadImage(imageFile)
      setUploading(false)
      await onAdd({ image_url: url, video_url: videoUrl.trim() || null, target_url: targetUrl.trim() || null, type })
      setShowForm(false); setImageFile(null); setImagePreview(null); setVideoUrl(''); setTargetUrl('')
      if (fileRef.current) fileRef.current.value = ''
    } catch (e) { setError(e.message) }
    finally { setSaving(false); setUploading(false) }
  }

  async function handleDelete() {
    if (!confirmId) return
    try { await onDelete(confirmId); setConfirmId(null) }
    catch (e) { setError(e.message) }
  }

  async function handleSaveLink(id) {
    try { await onUpdateLink(id, linkDraft.trim()); setEditingLinkId(null) }
    catch (e) { setError(e.message) }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between py-4">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
        </div>
        <Button size="sm" onClick={() => { setShowForm(f => !f); setImageFile(null); setImagePreview(null); setVideoUrl(''); setTargetUrl('') }}>
          <Plus className="h-4 w-4 mr-1.5" />{itemLabel} যোগ করুন
        </Button>
      </CardHeader>

      {showForm && (
        <div className="border-t border-border px-6 py-5">
          <form onSubmit={handleAdd} className="space-y-4 max-w-lg">
            <div className="space-y-1.5">
              <Label>ছবি <span className="text-destructive">*</span></Label>
              <div
                onClick={() => fileRef.current?.click()}
                className="flex h-40 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border hover:border-primary transition-colors overflow-hidden bg-muted/30"
              >
                {imagePreview
                  ? <img src={imagePreview} alt="preview" className="h-full w-full object-cover" />
                  : <><Upload className="h-7 w-7 text-muted-foreground mb-2" /><span className="text-xs text-muted-foreground">ছবি আপলোড করুন (JPG, PNG, WebP)</span></>
                }
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </div>

            {!showLink && (
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5" />YouTube ভিডিও লিংক (ঐচ্ছিক)
                </Label>
                <Input
                  value={videoUrl}
                  onChange={e => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground">লিংক দিলে ছবির উপর প্লে বাটন দেখাবে</p>
              </div>
            )}

            {showLink && (
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5" />ক্লিক করলে যেখানে যাবে (ঐচ্ছিক)
                </Label>
                <Input
                  value={targetUrl}
                  onChange={e => setTargetUrl(e.target.value)}
                  placeholder="/product/12 অথবা https://..."
                  className="font-mono text-xs"
                />
                <p className="text-[11px] text-muted-foreground">ভেতরের পেজ হলে / দিয়ে শুরু করুন, খালি রাখলে ব্যানারে ক্লিক কাজ করবে না</p>
              </div>
            )}

            <div className="flex gap-2">
              <Button type="submit" disabled={!imageFile || saving} size="sm">
                {uploading ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" />আপলোড হচ্ছে...</> : saving ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" />সংরক্ষণ...</> : `${itemLabel} যোগ করুন`}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)}>বাতিল</Button>
            </div>
          </form>
        </div>
      )}

      <CardContent className="p-0">
        {error && <Alert variant="destructive" className="m-4"><AlertDescription>{error}</AlertDescription></Alert>}

        {items.length === 0 && (
          <div className="py-16 text-center text-sm text-muted-foreground">
            কোনো {itemLabel} নেই। "{itemLabel} যোগ করুন" বাটন দিয়ে যোগ করুন।
          </div>
        )}

        {items.length > 0 && (
          <div className="divide-y divide-border">
            {items.map((item, idx) => (
              <div key={item.id} className="flex items-center gap-4 px-4 py-3">
                {/* Thumbnail */}
                <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                  <img src={item.image_url} alt={`${itemLabel} ${idx + 1}`} className="h-full w-full object-cover" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{itemLabel} {idx + 1}</p>

                  {!showLink && (
                    item.video_url
                      ? <p className="flex items-center gap-1 text-xs text-primary mt-0.5 truncate"><Play className="h-3 w-3 shrink-0" />{item.video_url}</p>
                      : <p className="text-xs text-muted-foreground mt-0.5">ভিডিও নেই</p>
                  )}

                  {showLink && editingLinkId !== item.id && (
                    <button
                      type="button"
                      onClick={() => { setEditingLinkId(item.id); setLinkDraft(item.target_url || '') }}
                      className="flex items-center gap-1 text-xs mt-0.5 truncate hover:underline max-w-full"
                    >
                      <Link2 className="h-3 w-3 shrink-0 text-muted-foreground" />
                      <span className={`truncate ${item.target_url ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {item.target_url || 'কোনো লিংক নেই — যোগ করতে ক্লিক করুন'}
                      </span>
                    </button>
                  )}
                  {showLink && editingLinkId === item.id && (
                    <div className="flex items-center gap-1.5 mt-1">
                      <Input
                        autoFocus
                        value={linkDraft}
                        onChange={e => setLinkDraft(e.target.value)}
                        placeholder="/product/12 অথবা https://..."
                        className="h-7 font-mono text-xs"
                      />
                      <Button size="sm" className="h-7 px-2 text-xs" onClick={() => handleSaveLink(item.id)}>সেভ</Button>
                      <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setEditingLinkId(null)}>বাতিল</Button>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => onMove(item.id, 'up')}
                    disabled={idx === 0}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    title="উপরে সরান"
                  >
                    <MoveUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => onMove(item.id, 'down')}
                    disabled={idx === items.length - 1}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    title="নিচে সরান"
                  >
                    <MoveDown className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setConfirmId(item.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:border-destructive hover:text-destructive transition-colors"
                    title="মুছুন"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={!!confirmId} onOpenChange={() => setConfirmId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{itemLabel} মুছবেন?</DialogTitle>
            <DialogDescription>এটি হোমপেজ থেকে মুছে ফেলা হবে।</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">বাতিল</Button></DialogClose>
            <Button variant="destructive" onClick={handleDelete}>হ্যাঁ, মুছুন</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

function SlidersTab() {
  const [slides, setSlides]   = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    api.adminGetSliders()
      .then(setSlides)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function handleAdd(payload) {
    const newSlide = await api.adminAddSlider(payload)
    setSlides(prev => [...prev, newSlide])
  }

  async function handleMove(id, direction) {
    const updated = await api.adminUpdateSlider(id, { direction })
    if (Array.isArray(updated)) setSlides(updated)
  }

  async function handleDelete(id) {
    await api.adminDeleteSlider(id)
    setSlides(prev => prev.filter(s => s.id !== id))
  }

  async function handleUpdateLink(id, target_url) {
    const updated = await api.adminUpdateSlider(id, { target_url })
    setSlides(prev => prev.map(s => s.id === id ? updated : s))
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>

  const heroSlides  = slides.filter(s => s.type !== 'side')
  const sideBanners = slides.filter(s => s.type === 'side')

  return (
    <div className="space-y-6">
      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      <SliderGroup
        title="প্রধান স্লাইডার"
        hint="হোমপেজের হিরো সেকশনে বড় ব্যানার হিসেবে ঘুরতে থাকে। সেরা ফলাফলের জন্য ১৬০০×৬০০ পিক্সেল সাইজের ছবি ব্যবহার করুন (অন্য সাইজেও চলবে, কিন্তু এই অনুপাতেই ক্রপ হয়ে দেখাবে)।"
        items={heroSlides}
        type="hero"
        itemLabel="স্লাইড"
        showLink={false}
        onAdd={handleAdd}
        onMove={handleMove}
        onDelete={handleDelete}
      />

      <SliderGroup
        title="সাইড ব্যানার"
        hint="হোমপেজে মূল স্লাইডারের পাশে সর্বোচ্চ ২টি দেখানো হয় (তালিকার প্রথম ২টি)। এগুলোও ১৬০০×৬০০ পিক্সেল সাইজের ছবি ব্যবহার করুন (প্রধান স্লাইডারের মতো একই অনুপাত)।"
        items={sideBanners}
        type="side"
        itemLabel="ব্যানার"
        showLink
        onAdd={handleAdd}
        onMove={handleMove}
        onDelete={handleDelete}
        onUpdateLink={handleUpdateLink}
      />
    </div>
  )
}

// ── Nav items config ──────────────────────────────────────
const NAV = [
  { id: 'overview',    label: 'ওভারভিউ',     Icon: LayoutDashboard },
  { id: 'orders',      label: 'অর্ডারসমূহ',  Icon: ShoppingCart    },
  { id: 'customers',   label: 'কাস্টমার লিস্ট', Icon: Users            },
  { id: 'products',    label: 'পণ্যসমূহ',    Icon: Package          },
  { id: 'landing',     label: 'ল্যান্ডিং পেজ', Icon: Rocket,        adminOnly: true },
  { id: 'categories',  label: 'ক্যাটাগরি',   Icon: LayoutGrid,       adminOnly: true },
  { id: 'pages',       label: 'পেজসমূহ',     Icon: FileText,         adminOnly: true },
  { id: 'sliders',     label: 'স্লাইডার',    Icon: SlidersHorizontal, adminOnly: true },
  { id: 'blog',        label: 'ব্লগ পোস্ট',  Icon: Newspaper,        adminOnly: true },
  { id: 'footer',      label: 'ফুটার',       Icon: LayoutTemplate,  adminOnly: true },
  { id: 'settings',    label: 'সেটিংস',     Icon: Settings,         adminOnly: true },
  { id: 'fraud',       label: 'ফ্রড প্রিভেনশন', Icon: Shield,       adminOnly: true },
  { id: 'coupons',     label: 'কুপন কোড',    Icon: Ticket,           adminOnly: true },
  { id: 'sales_popup', label: 'সেলস নোটিফিকেশন', Icon: Bell,       adminOnly: true },
  { id: 'users',       label: 'ইউজার ম্যানেজমেন্ট', Icon: Users,   superOnly: true },
  { id: 'moderators',  label: 'মডারেটর',     Icon: UserCog,          adminOnly: true },
  { id: 'audit_log',   label: 'অডিট লগ',     Icon: History,          adminOnly: true },
  { id: 'reports',     label: 'রিপোর্ট',      Icon: TrendingUp,       adminOnly: true },
]

// ── Dashboard Shell ───────────────────────────────────────
export default function Dashboard() {
  const { logout, isAdmin, isSuperadmin } = useAuth()
  const site = useSite()
  const navigate   = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const active = searchParams.get('tab') || 'overview'
  function setActive(id) {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      next.set('tab', id)
      return next
    }, { replace: true })
  }
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function handleLogout() { logout(); navigate('/admin', { replace: true }) }

  const visibleNav = NAV.filter(n => n.superOnly ? isSuperadmin : isAdmin || !n.adminOnly)
  const currentNav = visibleNav.find(n => n.id === active)

  const sections = {
    overview:   <OverviewSection />,
    orders:     <OrdersTab />,
    customers:  <CustomersTab />,
    products:   <ProductsTab />,
    landing:    <LandingPagesTab />,
    users:      <UsersTab />,
    categories: <CategoriesTab />,
    sliders:    <SlidersTab />,
    pages:      <PagesTab />,
    blog:       <BlogTab />,
    footer:     <FooterTab />,
    settings:   <SettingsTab />,
    fraud:      <FraudTab />,
    coupons:    <CouponsTab />,
    sales_popup: <SalesPopupTab />,
    moderators: <ModeratorsTab />,
    audit_log:  <AuditLogTab />,
    reports:    <ReportsTab />,
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">

      {/* ── Mobile overlay ── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Sidebar ── */}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-zinc-900 transition-transform duration-300 lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>

        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-800 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <ShoppingBag className="h-4 w-4 text-white" />
            </div>
            <span className="max-w-[9rem] truncate text-base font-black text-white">{site.name}</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-zinc-400 hover:text-white focus-visible:outline-none">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-500">মেনু</p>
          {visibleNav.map(({ id, label, Icon }) => {
            const isActive = active === id
            return (
              <button
                key={id}
                onClick={() => { setActive(id); setSidebarOpen(false) }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all focus-visible:outline-none ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
                {isActive && <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-60" />}
              </button>
            )
          })}
        </nav>

        {/* Bottom user */}
        <div className="shrink-0 border-t border-zinc-800 p-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors focus-visible:outline-none"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            লগআউট
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* Top header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-background px-5 lg:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-muted-foreground hover:text-foreground focus-visible:outline-none">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm font-semibold text-foreground">{currentNav?.label}</h1>
              <p className="text-[11px] text-muted-foreground hidden sm:block">{site.name} অ্যাডমিন প্যানেল</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2">
              {!isAdmin && (
                <span className="rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">মডারেটর</span>
              )}
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                {isSuperadmin ? 'S' : isAdmin ? 'A' : 'M'}
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-5 lg:p-6">
          {sections[active]}
        </main>
      </div>
    </div>
  )
}
