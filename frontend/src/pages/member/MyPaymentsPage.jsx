import { useEffect, useState } from 'react'
import { Wallet } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import StatCard from '../../components/StatCard'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function MyPaymentsPage() {
  const { error: showError } = useNotification()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient
      .get('/payments/my-payments/')
      .then((res) => setData(res.data))
      .catch((err) => showError(extractApiError(err, 'Failed to load payment history.')))
      .finally(() => setLoading(false))
  }, [showError])

  const columns = [
    { key: 'receipt', label: 'Receipt', render: (p) => <span className="font-mono text-xs text-emerald-300">{p.receipt_number}</span> },
    { key: 'plan', label: 'For', render: (p) => <span className="text-xs text-white">{p.plan_name || 'General Payment'}</span> },
    { key: 'amount', label: 'Amount', render: (p) => <span className="font-semibold text-white">₹{p.amount}</span> },
    { key: 'method', label: 'Method', render: (p) => <span className="text-xs uppercase text-zinc-400">{p.payment_method.replace('_', ' ')}</span> },
    {
      key: 'status',
      label: 'Status',
      render: (p) => (
        <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${
          p.status === 'completed'
            ? 'bg-emerald-500/10 text-emerald-300'
            : p.status === 'pending'
              ? 'bg-amber-500/10 text-amber-300'
              : 'bg-rose-500/10 text-rose-300'
        }`}>
          {p.status}
        </span>
      ),
    },
    { key: 'date', label: 'Date', render: (p) => <span className="text-xs text-zinc-400">{p.payment_date}</span> },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Payment History</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Verified payment records logged by the gym administration.
        </p>
      </div>
      <div className="max-w-sm">
        <StatCard
          icon={Wallet}
          label="Total Recorded Paid"
          value={data ? `₹${Number(data.total_paid).toFixed(2)}` : '—'}
          hint="Only completed records included"
        />
      </div>
      <DataTable
        columns={columns}
        rows={data?.payments || []}
        loading={loading}
        emptyTitle="No payment records yet"
        emptyDescription="Payments recorded by an Admin appear here with receipt numbers."
      />
    </div>
  )
}
