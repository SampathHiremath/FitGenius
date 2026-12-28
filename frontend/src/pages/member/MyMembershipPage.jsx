import { useEffect, useState } from 'react'
import { CalendarDays, CreditCard } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function MyMembershipPage() {
  const { error: showError } = useNotification()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient
      .get('/memberships/my-membership/')
      .then((res) => setData(res.data))
      .catch((err) => showError(extractApiError(err, 'Failed to load membership.')))
      .finally(() => setLoading(false))
  }, [showError])

  if (loading) return <LoadingSpinner label="Loading membership details..." />

  const current = data?.current_subscription

  const columns = [
    { key: 'plan', label: 'Plan', render: (s) => <span className="font-semibold text-white">{s.plan_name}</span> },
    { key: 'period', label: 'Period', render: (s) => <span className="text-xs text-zinc-300">{s.start_date} → {s.end_date}</span> },
    { key: 'price', label: 'Price', render: (s) => <span className="text-xs text-emerald-300">₹{s.plan_price}</span> },
    {
      key: 'status',
      label: 'Status',
      render: (s) => (
        <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
          s.effective_status === 'active'
            ? 'bg-emerald-500/10 text-emerald-300'
            : s.effective_status === 'expired'
              ? 'bg-rose-500/10 text-rose-300'
              : 'bg-amber-500/10 text-amber-300'
        }`}>
          {s.effective_status}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">My Membership</h1>
        <p className="mt-1 text-sm text-zinc-400">
          View your current subscription status, expiry date, and renewal history.
        </p>
      </div>

      {current ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-zinc-900 to-emerald-950/25 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <CreditCard className="h-4 w-4" /> Current Plan
              </p>
              <h2 className="mt-2 text-2xl font-bold text-white">{current.plan_name}</h2>
              <p className="mt-1 flex items-center gap-2 text-sm text-zinc-400">
                <CalendarDays className="h-4 w-4" />
                {current.start_date} to {current.end_date}
              </p>
            </div>
            <div className="text-right">
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold capitalize text-emerald-300">
                {current.effective_status}
              </span>
              <p className="mt-2 text-sm font-semibold text-white">
                {current.days_remaining} days remaining
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-400">
          You do not have an active membership yet. Contact the gym Admin to subscribe to a plan.
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-white">Subscription History</h2>
        <DataTable
          columns={columns}
          rows={data?.history || []}
          loading={false}
          emptyTitle="No membership history"
          emptyDescription="Your past and active subscriptions will appear here."
        />
      </section>
    </div>
  )
}
