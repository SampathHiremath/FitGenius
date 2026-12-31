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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.first_name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Member Code: <span className="font-semibold text-slate-900">{profile?.member_code || '—'}</span>
          </p>
        </div>
        <Link to="/member/fitness-profile" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700">
          Update Fitness Profile <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Activity} label="Current Weight" value={loading ? '—' : profile?.current_weight_kg ? `${profile.current_weight_kg} kg` : 'Not set'} hint={profile?.target_weight_kg ? `Target: ${profile.target_weight_kg} kg` : 'Set in Fitness Profile'} />
        <StatCard icon={UserCheck} label="BMI Estimate" value={loading ? '—' : profile?.bmi ?? '—'} hint={profile?.fitness_goal ? profile.fitness_goal.replace(/_/g, ' ') : ''} />
        <Link to="/ai-studio" className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">AI Assistant</p>
              <p className="mt-1.5 text-2xl font-bold text-slate-900">Open Studio</p>
              <p className="mt-1 text-xs text-slate-500">Chat, workouts &amp; meal plans</p>
            </div>
            <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
              <Bot className="h-4 w-4" />
            </div>
          </div>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">Assigned Trainer</h2>
          {trainer ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3">
                {trainer.profile_photo_url ? (
                  <img src={trainer.profile_photo_url} alt={trainer.full_name} className="h-11 w-11 rounded-full border border-slate-200 object-cover" />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                    {trainer.full_name[0]}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900">{trainer.full_name}</p>
                  <p className="text-xs text-slate-500">{trainer.specialization} &middot; {trainer.experience_years} yrs exp</p>
                </div>
              </div>
              <div className="space-y-1 text-xs text-slate-600">
                <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-400" /> {trainer.email}</p>
                {trainer.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-slate-400" /> {trainer.phone}</p>}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No trainer assigned yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <MessageSquareText className="h-4 w-4 text-slate-500" /> Trainer Feedback
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {profile?.trainer_notes || 'No feedback notes from your trainer yet.'}
          </p>
        </section>
      </div>
    </div>
  )
}
