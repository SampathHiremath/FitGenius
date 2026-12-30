import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, Dumbbell, Users } from 'lucide-react'
import apiClient from '../api/client'
import StatCard from '../components/StatCard'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import { extractApiError } from '../utils/errorMessage'

export default function TrainerDashboardPage() {
  const { user } = useAuth()
  const { error: showError } = useNotification()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient
      .get('/trainers/me/')
      .then((res) => setProfile(res.data))
      .catch((err) => showError(extractApiError(err, 'Failed to load trainer profile.')))
      .finally(() => setLoading(false))
  }, [showError])

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Coach {user?.first_name}&apos;s Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {profile?.specialization || 'General Fitness'}
            {profile?.certification ? ` · ${profile.certification}` : ''}
          </p>
        </div>
        <Link
          to="/trainer/members"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          View Assigned Members <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Users}
          label="Assigned Members"
          value={loading ? '—' : profile?.assigned_members_count ?? 0}
          hint="Scoped strictly to your roster"
        />
        <StatCard
          icon={Award}
          label="Experience"
          value={loading ? '—' : `${profile?.experience_years ?? 0} yrs`}
          hint={profile?.is_available ? 'Accepting new clients' : 'Currently unavailable'}
          accent="sky"
        />
        <Link
          to="/trainer/workouts"
          className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 transition hover:border-emerald-500/40"
        >
          <Dumbbell className="h-5 w-5 text-emerald-400" />
          <p className="mt-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
            Workout Plans
          </p>
          <p className="mt-1 text-lg font-bold text-white">Manage Plans</p>
          <p className="mt-1 text-xs text-zinc-400">Build exercises &amp; weekly schedules</p>
        </Link>
      </div>
    </div>
  )
}
