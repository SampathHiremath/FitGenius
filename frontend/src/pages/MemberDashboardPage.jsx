import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowRight, Bot, Mail, MessageSquareText, Phone, UserCheck } from 'lucide-react'
import apiClient from '../api/client'
import StatCard from '../components/StatCard'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import { extractApiError } from '../utils/errorMessage'

export default function MemberDashboardPage() {
  const { user } = useAuth()
  const { error: showError } = useNotification()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient
      .get('/members/me/')
      .then((res) => setProfile(res.data))
      .catch((err) => showError(extractApiError(err, 'Failed to load member summary.')))
      .finally(() => setLoading(false))
  }, [showError])

  const trainer = profile?.assigned_trainer_detail

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Welcome, {user?.first_name}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Member Code:{' '}
            <span className="font-semibold text-emerald-400">
              {profile?.member_code || '—'}
            </span>
          </p>
        </div>
        <Link
          to="/member/fitness-profile"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          Update Fitness Profile <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Activity}
          label="Current Weight"
          value={loading ? '—' : profile?.current_weight_kg ? `${profile.current_weight_kg} kg` : 'Not set'}
          hint={profile?.target_weight_kg ? `Target: ${profile.target_weight_kg} kg` : 'Set in Fitness Profile'}
        />
        <StatCard
          icon={UserCheck}
          label="BMI Estimate"
          value={loading ? '—' : profile?.bmi ?? '—'}
          hint={profile?.fitness_goal ? profile.fitness_goal.replace(/_/g, ' ') : ''}
          accent="sky"
        />
        <Link
          to="/member/progress"
          className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 transition hover:border-emerald-500/40"
        >
          <Bot className="h-5 w-5 text-emerald-400" />
          <p className="mt-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
            Workouts &amp; Progress
          </p>
          <p className="mt-1 text-lg font-bold text-white">View Charts</p>
          <p className="mt-1 text-xs text-zinc-400">Log sessions &amp; track weight trend</p>
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6">
          <h2 className="text-base font-semibold text-white">Assigned Trainer</h2>
          {trainer ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3.5">
                {trainer.profile_photo_url ? (
                  <img
                    src={trainer.profile_photo_url}
                    alt={trainer.full_name}
                    className="h-12 w-12 rounded-full object-cover ring-2 ring-emerald-500/40"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-base font-bold text-emerald-300">
                    {trainer.full_name[0]}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-white">{trainer.full_name}</p>
                  <p className="text-xs text-emerald-400">
                    {trainer.specialization} &middot; {trainer.experience_years} yrs exp
                  </p>
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-zinc-400">
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-zinc-500" />
                  {trainer.email}
                </p>
                {trainer.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-zinc-500" />
                    {trainer.phone}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-zinc-400">
              No trainer assigned yet. An Admin will assign a coach to your account soon.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <MessageSquareText className="h-4 w-4 text-emerald-400" />
            Trainer Feedback
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300">
            {profile?.trainer_notes || 'No feedback notes from your trainer yet.'}
          </p>
        </section>
      </div>
    </div>
  )
}
