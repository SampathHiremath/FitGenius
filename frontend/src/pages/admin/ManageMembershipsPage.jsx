import { useCallback, useEffect, useState } from 'react'
import { Loader2, Plus, RefreshCw } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500'

function StatusBadge({ status }) {
  const cls =
    status === 'active'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : status === 'expired'
        ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}>
      {status}
    </span>
  )
}

export default function ManageMembershipsPage() {
  const { success, error: showError } = useNotification()
  const [tab, setTab] = useState('subscriptions')

  const [plans, setPlans] = useState([])
  const [subs, setSubs] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  const [planOpen, setPlanOpen] = useState(false)
  const [planForm, setPlanForm] = useState({
    name: '',
    duration_type: 'monthly',
    price: '',
    description: '',
    featuresText: '',
    is_active: true,
  })
  const [savingPlan, setSavingPlan] = useState(false)

  const [subOpen, setSubOpen] = useState(false)
  const [subForm, setSubForm] = useState({ member: '', plan: '', status: 'pending', notes: '' })
  const [savingSub, setSavingSub] = useState(false)
  const [renewingId, setRenewingId] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [plansRes, subsRes, membersRes] = await Promise.all([
        apiClient.get('/memberships/plans/'),
        apiClient.get('/memberships/subscriptions/'),
        apiClient.get('/members/'),
      ])
      setPlans(plansRes.data.results || plansRes.data)
      setSubs(subsRes.data.results || subsRes.data)
      setMembers(membersRes.data.results || membersRes.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load membership data.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCreatePlan = async (e) => {
    e.preventDefault()
    setSavingPlan(true)
    try {
      const features = planForm.featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      await apiClient.post('/memberships/plans/', {
        name: planForm.name,
        duration_type: planForm.duration_type,
        price: planForm.price,
        description: planForm.description,
        features,
        is_active: planForm.is_active,
      })
      success('Membership plan created.')
      setPlanOpen(false)
      setPlanForm({ name: '', duration_type: 'monthly', price: '', description: '', featuresText: '', is_active: true })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not create plan.'))
    } finally {
      setSavingPlan(false)
    }
  }

  const handleCreateSub = async (e) => {
    e.preventDefault()
    setSavingSub(true)
    try {
      await apiClient.post('/memberships/subscriptions/', {
        member: Number(subForm.member),
        plan: Number(subForm.plan),
        status: subForm.status,
        notes: subForm.notes,
      })
      success('Subscription created.')
      setSubOpen(false)
      setSubForm({ member: '', plan: '', status: 'pending', notes: '' })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not create subscription.'))
    } finally {
      setSavingSub(false)
    }
  }

  const handleRenew = async (subId) => {
    setRenewingId(subId)
    try {
      await apiClient.post(`/memberships/subscriptions/${subId}/renew/`, { status: 'active' })
      success('Subscription renewed!')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not renew subscription.'))
    } finally {
      setRenewingId(null)
    }
  }

  const subColumns = [
    {
      key: 'member',
      label: 'Member',
      render: (s) => (
        <div>
          <p className="font-semibold text-white">{s.member_name}</p>
          <p className="text-xs text-zinc-400">{s.member_code}</p>
        </div>
      ),
    },
    {
      key: 'plan',
      label: 'Plan',
      render: (s) => (
        <div>
          <p className="text-xs font-medium text-emerald-300">{s.plan_name}</p>
          <p className="text-xs text-zinc-500 capitalize">{s.plan_duration_type.replace('_', ' ')}</p>
        </div>
      ),
    },
    {
      key: 'dates',
      label: 'Period',
      render: (s) => (
        <span className="text-xs text-zinc-300">
          {s.start_date} → {s.end_date}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (s) => <StatusBadge status={s.effective_status} />,
    },
    {
      key: 'actions',
      label: 'Action',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (s) => (
        <button
          type="button"
          onClick={() => handleRenew(s.id)}
          disabled={renewingId === s.id}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
        >
          {renewingId === s.id ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Renew
        </button>
      ),
    },
  ]

  const planColumns = [
    {
      key: 'name',
      label: 'Plan',
      render: (p) => (
        <div>
          <p className="font-semibold text-white">{p.name}</p>
          <p className="text-xs text-zinc-500">{p.description || '—'}</p>
        </div>
      ),
    },
    {
      key: 'duration',
      label: 'Duration',
      render: (p) => (
        <span className="text-xs capitalize text-zinc-300">
          {p.duration_type.replace('_', ' ')} ({p.duration_days} days)
        </span>
      ),
    },
    {
      key: 'price',
      label: 'Price',
      render: (p) => <span className="font-semibold text-emerald-400">₹{p.price}</span>,
    },
    {
      key: 'active',
      label: 'Status',
      render: (p) => (
        <span className={`rounded-full px-2.5 py-0.5 text-xs ${p.is_active ? 'bg-emerald-500/10 text-emerald-300' : 'bg-zinc-800 text-zinc-400'}`}>
          {p.is_active ? 'Active' : 'Archived'}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Memberships &amp; Plans</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Configure membership tiers, subscribe members, and track renewals &amp; expiries.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => setPlanOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-200 hover:border-emerald-500/40"
          >
            <Plus className="h-3.5 w-3.5" /> New Plan
          </button>
          <button
            type="button"
            onClick={() => setSubOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" /> Subscribe Member
          </button>
        </div>
      </div>

      <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900/60 p-1">
        {['subscriptions', 'plans'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold capitalize transition ${
              tab === t ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'subscriptions' ? (
        <DataTable
          columns={subColumns}
          rows={subs}
          loading={loading}
          emptyTitle="No subscriptions yet"
          emptyDescription="Create a plan and subscribe a member to start tracking."
        />
      ) : (
        <DataTable
          columns={planColumns}
          rows={plans}
          loading={loading}
          emptyTitle="No membership plans"
          emptyDescription="Click New Plan to add monthly, quarterly, half-yearly, or yearly tiers."
        />
      )}

      <Modal open={planOpen} onClose={() => setPlanOpen(false)} title="Create Membership Plan" size="md">
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Plan Name</label>
            <input required value={planForm.name} onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))} className={inputCls} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Duration Type</label>
              <select value={planForm.duration_type} onChange={(e) => setPlanForm((p) => ({ ...p, duration_type: e.target.value }))} className={inputCls}>
                <option value="monthly">Monthly (30 days)</option>
                <option value="quarterly">Quarterly (90 days)</option>
                <option value="half_yearly">Half-Yearly (180 days)</option>
                <option value="yearly">Yearly (365 days)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Price</label>
              <input required type="number" step="0.01" min="0" value={planForm.price} onChange={(e) => setPlanForm((p) => ({ ...p, price: e.target.value }))} className={inputCls} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Description</label>
            <textarea rows={2} value={planForm.description} onChange={(e) => setPlanForm((p) => ({ ...p, description: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Features (one per line)</label>
            <textarea rows={3} value={planForm.featuresText} onChange={(e) => setPlanForm((p) => ({ ...p, featuresText: e.target.value }))} placeholder={'Full gym floor access\nLocker room'} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setPlanOpen(false)} className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300">Cancel</button>
            <button type="submit" disabled={savingPlan} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60">
              {savingPlan && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Create Plan
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={subOpen} onClose={() => setSubOpen(false)} title="Subscribe Member" size="md">
        <form onSubmit={handleCreateSub} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Member</label>
            <select required value={subForm.member} onChange={(e) => setSubForm((p) => ({ ...p, member: e.target.value }))} className={inputCls}>
              <option value="">Select member...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.user.full_name} ({m.member_code})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Plan</label>
            <select required value={subForm.plan} onChange={(e) => setSubForm((p) => ({ ...p, plan: e.target.value }))} className={inputCls}>
              <option value="">Select plan...</option>
              {plans.filter((p) => p.is_active).map((p) => (
                <option key={p.id} value={p.id}>{p.name} — ₹{p.price} ({p.duration_days}d)</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Initial Status</label>
            <select value={subForm.status} onChange={(e) => setSubForm((p) => ({ ...p, status: e.target.value }))} className={inputCls}>
              <option value="pending">Pending (activates when completed payment recorded)</option>
              <option value="active">Active</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Notes</label>
            <input value={subForm.notes} onChange={(e) => setSubForm((p) => ({ ...p, notes: e.target.value }))} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setSubOpen(false)} className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300">Cancel</button>
            <button type="submit" disabled={savingSub} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60">
              {savingSub && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Subscribe
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
