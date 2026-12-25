import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, UserCheck, UserMinus, Users } from 'lucide-react'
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
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient
      .get('/members/overview/')
      .then((res) => setOverview(res.data))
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
            Welcome back, {user?.first_name}. Live counts from MySQL (`fitgenius_db`).
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/admin/members"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            Manage Members <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/admin/trainers"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:border-emerald-500/40 hover:text-white"
          >
            Manage Trainers
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Total Members"
          value={loading ? '—' : overview?.total_members ?? 0}
          hint={`${overview?.active_members ?? 0} active accounts`}
        />
        <StatCard
          icon={UserCheck}
          label="Total Trainers"
          value={loading ? '—' : overview?.total_trainers ?? 0}
          hint={`${overview?.available_trainers ?? 0} available`}
          accent="sky"
        />
        <StatCard
          icon={UserMinus}
          label="Unassigned Members"
          value={loading ? '—' : overview?.unassigned_members ?? 0}
          hint="Need a trainer assigned"
          accent="amber"
        />
        <StatCard
          label="Memberships / Revenue"
          value="Phase 4"
          hint="Live billing & attendance next"
          accent="zinc"
        />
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
