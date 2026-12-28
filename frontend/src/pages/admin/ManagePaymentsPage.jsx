import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, Clock, Loader2, Plus, Wallet } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatCard from '../../components/StatCard'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500'

export default function ManagePaymentsPage() {
  const { success, error: showError } = useNotification()
  const [payments, setPayments] = useState([])
  const [summary, setSummary] = useState(null)
  const [members, setMembers] = useState([])
  const [subs, setSubs] = useState([])
  const [loading, setLoading] = useState(true)

  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    member: '',
    subscription: '',
    amount: '',
    payment_method: 'upi',
    status: 'completed',
    reference_number: '',
    notes: '',
  })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [payRes, sumRes, memRes, subRes] = await Promise.all([
        apiClient.get('/payments/'),
        apiClient.get('/payments/revenue-summary/'),
        apiClient.get('/members/'),
        apiClient.get('/memberships/subscriptions/'),
      ])
      setPayments(payRes.data.results || payRes.data)
      setSummary(sumRes.data)
      setMembers(memRes.data.results || memRes.data)
      setSubs(subRes.data.results || subRes.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load payments.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    loadData()
  }, [loadData])

  const memberSubs = subs.filter((s) => String(s.member) === String(form.member))

  const handleRecord = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiClient.post('/payments/', {
        member: Number(form.member),
        subscription: form.subscription ? Number(form.subscription) : null,
        amount: form.amount,
        payment_method: form.payment_method,
        status: form.status,
        reference_number: form.reference_number,
        notes: form.notes,
      })
      success('Payment record saved.')
      setOpen(false)
      setForm({ member: '', subscription: '', amount: '', payment_method: 'upi', status: 'completed', reference_number: '', notes: '' })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not record payment.'))
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    {
      key: 'receipt',
      label: 'Receipt',
      render: (p) => <span className="font-mono text-xs text-emerald-300">{p.receipt_number}</span>,
    },
    {
      key: 'member',
      label: 'Member',
      render: (p) => (
        <div>
          <p className="font-semibold text-white">{p.member_name}</p>
          <p className="text-xs text-zinc-500">{p.plan_name || 'General'}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (p) => <span className="font-semibold text-white">₹{p.amount}</span>,
    },
    {
      key: 'method',
      label: 'Method',
      render: (p) => <span className="text-xs uppercase text-zinc-400">{p.payment_method.replace('_', ' ')}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (p) => (
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
            p.status === 'completed'
              ? 'bg-emerald-500/10 text-emerald-300'
              : p.status === 'pending'
                ? 'bg-amber-500/10 text-amber-300'
                : 'bg-rose-500/10 text-rose-300'
          }`}
        >
          {p.status}
        </span>
      ),
    },
    {
      key: 'date',
      label: 'Date',
      render: (p) => <span className="text-xs text-zinc-400">{p.payment_date}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Payment Records</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manual payment recording (no online gateway). Only recorded completed payments count as revenue.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" /> Record Payment
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Wallet} label="Monthly Revenue" value={summary ? `₹${summary.monthly_revenue.toFixed(2)}` : '—'} hint="Completed this month" />
        <StatCard icon={CheckCircle2} label="Total Revenue" value={summary ? `₹${summary.total_revenue.toFixed(2)}` : '—'} hint={`${summary?.completed_count ?? 0} completed records`} accent="sky" />
        <StatCard icon={Clock} label="Pending Records" value={summary?.pending_count ?? '—'} hint="Awaiting confirmation" accent="amber" />
      </div>

      <DataTable
        columns={columns}
        rows={payments}
        loading={loading}
        emptyTitle="No payments recorded yet"
        emptyDescription="Click Record Payment to log an in-person or transferred payment."
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Record Payment" subtitle="Manually records a received or pending payment in MySQL." size="md">
        <form onSubmit={handleRecord} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Member</label>
            <select required value={form.member} onChange={(e) => setForm((p) => ({ ...p, member: e.target.value, subscription: '' }))} className={inputCls}>
              <option value="">Select member...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.user.full_name} ({m.member_code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Link Subscription (Optional)</label>
            <select
              value={form.subscription}
              onChange={(e) => {
                const subId = e.target.value
                const match = memberSubs.find((s) => String(s.id) === subId)
                setForm((p) => ({ ...p, subscription: subId, amount: match ? match.plan_price : p.amount }))
              }}
              className={inputCls}
            >
              <option value="">None / General</option>
              {memberSubs.map((s) => (
                <option key={s.id} value={s.id}>{s.plan_name} ({s.effective_status}) — ₹{s.plan_price}</option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Amount</label>
              <input required type="number" step="0.01" min="0.01" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Method</label>
              <select value={form.payment_method} onChange={(e) => setForm((p) => ({ ...p, payment_method: e.target.value }))} className={inputCls}>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="card">Card (In-Person)</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Status</label>
              <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className={inputCls}>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Reference # (Optional)</label>
              <input value={form.reference_number} onChange={(e) => setForm((p) => ({ ...p, reference_number: e.target.value }))} className={inputCls} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Notes</label>
            <input value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60">
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save Payment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
