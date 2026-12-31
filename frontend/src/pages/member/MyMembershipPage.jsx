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
    apiClient.get('/memberships/my-membership/').then((res) => setData(res.data)).catch((err) => showError(extractApiError(err, 'Failed to load membership.'))).finally(() => setLoading(false))
  }, [showError])

  if (loading) return <LoadingSpinner label="Loading membership..." />
  const current = data?.current_subscription

  const columns = [
    { key: 'plan', label: 'Plan', render: (s) => <span className="font-semibold text-slate-900">{s.plan_name}</span> },
    { key: 'period', label: 'Period', render: (s) => <span className="text-xs text-slate-600">{s.start_date} → {s.end_date}</span> },
    { key: 'price', label: 'Price', render: (s) => <span className="text-xs text-slate-700">₹{s.plan_price}</span> },
    { key: 'status', label: 'Status', render: (s) => <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${s.effective_status === 'active' ? 'bg-green-50 text-green-700' : s.effective_status === 'expired' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>{s.effective_status}</span> },
  ]

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-bold text-slate-900">My Membership</h1><p className="mt-1 text-sm text-slate-500">Current subscription, expiry date, and history.</p></div>
      {current ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><CreditCard className="h-4 w-4" /> Current Plan</p>
            <h2 className="mt-1.5 text-xl font-bold text-slate-900">{current.plan_name}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600"><CalendarDays className="h-4 w-4 text-slate-400" /> {current.start_date} to {current.end_date}</p>
          </div>
          <div className="text-right">
            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold capitalize text-green-700">{current.effective_status}</span>
            <p className="mt-2 text-sm font-semibold text-slate-900">{current.days_remaining} days remaining</p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">No active membership yet. Contact the Admin to subscribe.</div>
      )}
      <DataTable columns={columns} rows={data?.history || []} loading={false} emptyTitle="No membership history" emptyDescription="Your subscriptions appear here." />
    </div>
  )
}
