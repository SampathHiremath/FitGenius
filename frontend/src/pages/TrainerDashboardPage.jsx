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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Coach {user?.first_name}&apos;s Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            {profile?.specialization || 'General Fitness'}
            {profile?.certification ? ` · ${profile.certification}` : ''}
          </p>
        </div>
        <Link to="/trainer/members" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700">
          Assigned Members <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Users} label="Assigned Members" value={loading ? '—' : profile?.assigned_members_count ?? 0} hint="Only members assigned to you" />
        <StatCard icon={Award} label="Experience" value={loading ? '—' : `${profile?.experience_years ?? 0} yrs`} hint={profile?.is_available ? 'Accepting new clients' : 'Unavailable'} />
        <Link to="/trainer/workouts" className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Workout Plans</p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900">Manage</p>
              <p className="mt-1 text-xs text-slate-500">Create exercises &amp; schedules</p>
            </div>
            <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
              <Dumbbell className="h-4 w-4" />
            </div>
          </div>
        </Link>
      </div>
    </div>
  )
}
