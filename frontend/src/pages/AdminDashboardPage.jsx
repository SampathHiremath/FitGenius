import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck2, CreditCard, UserCheck, Users, Wallet } from 'lucide-react'
import apiClient from '../api/client'
import DataTable from '../components/DataTable'
import StatCard from '../components/StatCard'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import { extractApiError } from '../utils/errorMessage'

export default function AdminDashboardPage() {
  const { user } = useAuth()
  const { error: showError } = useNotification()
  const [overview, setOverview] = useState(null)
  const [revenue, setRevenue] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      apiClient.get('/members/overview/'),
      apiClient.get('/payments/revenue-summary/'),
      apiClient.get('/attendance/reports/'),
    ])
      .then(([ovRes, revRes, attRes]) => {
        setOverview(ovRes.data)
        setRevenue(revRes.data)
        setAttendance(attRes.data)
      })
      .catch((err) => showError(extractApiError(err, 'Failed to load dashboard overview.')))
      .finally(() => setLoading(false))
  }, [showError])

  const recentColumns = [
    {
      key: 'member',
      label: 'Member',
      render: (m) => (
        <div>
          <p className="font-semibold text-white">{m.user.full_name}</p>
          <p className="text-xs text-zinc-400">
            {m.member_code} &middot; {m.user.email}
          </p>
        </div>
      ),
    },
    {
      key: 'goal',
      label: 'Goal',
      render: (m) => (
        <span className="text-xs capitalize text-emerald-300">
          {m.fitness_goal.replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      key: 'trainer',
      label: 'Trainer',
      render: (m) => (
        <span className="text-xs text-zinc-300">
          {m.assigned_trainer_detail?.full_name || 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'joined',
      label: 'Joined',
      render: (m) => <span className="text-xs text-zinc-400">{m.joined_date}</span>,
    },
  ]

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Welcome back, {user?.first_name}. Live operational metrics from MySQL.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/memberships"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Memberships <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/admin/payments"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:border-emerald-500/40 hover:text-white"
          >
            Record Payment
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total Members"
          value={loading ? '—' : overview?.total_members ?? 0}
          hint={`${overview?.unassigned_members ?? 0} unassigned`}
        />
        <StatCard
          icon={UserCheck}
          label="Total Trainers"
          value={loading ? '—' : overview?.total_trainers ?? 0}
          hint={`${overview?.available_trainers ?? 0} available`}
          accent="sky"
        />
        <StatCard
          icon={Wallet}
          label="Monthly Revenue"
          value={loading ? '—' : `₹${(revenue?.monthly_revenue ?? 0).toFixed(2)}`}
          hint={`${revenue?.completed_count ?? 0} completed payments`}
          accent="emerald"
        />
        <StatCard
          icon={CalendarCheck2}
          label="Today Check-Ins"
          value={loading ? '—' : attendance?.today_check_ins ?? 0}
          hint={`${attendance?.currently_checked_in ?? 0} currently in gym`}
          accent="amber"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/admin/memberships" className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4 transition hover:border-emerald-500/40">
          <CreditCard className="h-4 w-4 text-emerald-400" />
          <p className="mt-2 text-sm font-semibold text-white">Manage Memberships</p>
          <p className="text-xs text-zinc-500">Plans, subscriptions, renewals &amp; expiries</p>
        </Link>
        <Link to="/admin/payments" className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4 transition hover:border-emerald-500/40">
          <Wallet className="h-4 w-4 text-sky-400" />
          <p className="mt-2 text-sm font-semibold text-white">Payment Ledger</p>
          <p className="text-xs text-zinc-500">Manual receipts &amp; revenue summary</p>
        </Link>
        <Link to="/admin/attendance" className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4 transition hover:border-emerald-500/40">
          <CalendarCheck2 className="h-4 w-4 text-amber-400" />
          <p className="mt-2 text-sm font-semibold text-white">Attendance Desk</p>
          <p className="text-xs text-zinc-500">Check-ins, check-outs &amp; daily counts</p>
        </Link>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Recent Member Registrations</h2>
          <Link to="/admin/members" className="text-xs font-medium text-emerald-400 hover:text-emerald-300">
            View all
          </Link>
        </div>
        <DataTable
          columns={recentColumns}
          rows={overview?.recent_members || []}
          loading={loading}
          emptyTitle="No members registered yet"
          emptyDescription="Register a member or add one from Manage Members."
        />
      </section>
    </div>
  )
}
