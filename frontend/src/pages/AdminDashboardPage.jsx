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
          <p className="font-semibold text-slate-900">{m.user.full_name}</p>
          <p className="text-xs text-slate-500">{m.member_code} &middot; {m.user.email}</p>
        </div>
      ),
    },
    {
      key: 'goal',
      label: 'Goal',
      render: (m) => <span className="text-xs capitalize text-slate-700">{m.fitness_goal.replace(/_/g, ' ')}</span>,
    },
    {
      key: 'trainer',
      label: 'Trainer',
      render: (m) => <span className="text-xs text-slate-600">{m.assigned_trainer_detail?.full_name || 'Unassigned'}</span>,
    },
    {
      key: 'joined',
      label: 'Joined',
      render: (m) => <span className="text-xs text-slate-500">{m.joined_date}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Welcome back, {user?.first_name}. Overview of your gym operations.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/memberships" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700">
            Memberships <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link to="/admin/payments" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Record Payment
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total Members" value={loading ? '—' : overview?.total_members ?? 0} hint={`${overview?.unassigned_members ?? 0} unassigned`} />
        <StatCard icon={UserCheck} label="Total Trainers" value={loading ? '—' : overview?.total_trainers ?? 0} hint={`${overview?.available_trainers ?? 0} available`} />
        <StatCard icon={Wallet} label="Monthly Revenue" value={loading ? '—' : `₹${(revenue?.monthly_revenue ?? 0).toFixed(2)}`} hint={`${revenue?.completed_count ?? 0} completed payments`} />
        <StatCard icon={CalendarCheck2} label="Today Check-Ins" value={loading ? '—' : attendance?.today_check_ins ?? 0} hint={`${attendance?.currently_checked_in ?? 0} currently in gym`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/admin/memberships" className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300">
          <CreditCard className="h-4 w-4 text-blue-600" />
          <p className="mt-2 text-sm font-semibold text-slate-900">Memberships</p>
          <p className="text-xs text-slate-500">Plans, subscriptions, and renewals</p>
        </Link>
        <Link to="/admin/payments" className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300">
          <Wallet className="h-4 w-4 text-blue-600" />
          <p className="mt-2 text-sm font-semibold text-slate-900">Payment Records</p>
          <p className="text-xs text-slate-500">Receipts and revenue summary</p>
        </Link>
        <Link to="/admin/attendance" className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300">
          <CalendarCheck2 className="h-4 w-4 text-blue-600" />
          <p className="mt-2 text-sm font-semibold text-slate-900">Attendance</p>
          <p className="text-xs text-slate-500">Check-ins, check-outs, and logs</p>
        </Link>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Recent Member Registrations</h2>
          <Link to="/admin/members" className="text-xs font-medium text-blue-600 hover:underline">View all</Link>
        </div>
        <DataTable columns={recentColumns} rows={overview?.recent_members || []} loading={loading} emptyTitle="No members registered yet" emptyDescription="Add a member from the Members page." />
      </section>
    </div>
  )
}
