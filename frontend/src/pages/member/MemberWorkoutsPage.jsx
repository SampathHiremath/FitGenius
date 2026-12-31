import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Dumbbell } from 'lucide-react'
import apiClient from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function MemberWorkoutsPage() {
  const { error: showError } = useNotification()
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient.get('/workouts/plans/').then((res) => setPlans(res.data.results || res.data)).catch((err) => showError(extractApiError(err, 'Failed to load workouts.'))).finally(() => setLoading(false))
  }, [showError])

  if (loading) return <LoadingSpinner label="Loading your workouts..." />

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-slate-900">My Workout Plans</h1><p className="mt-1 text-sm text-slate-500">Plans assigned by your trainer or admin.</p></div>
        <Link to="/member/progress" className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700">Log Progress <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
      {plans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center"><Dumbbell className="mx-auto h-7 w-7 text-slate-400" /><p className="mt-2 text-sm font-semibold text-slate-800">No assigned workout plans yet</p></div>
      ) : (
        <div className="space-y-4">
          {plans.map((plan) => (
            <section key={plan.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{plan.title}</h2>
                <p className="mt-0.5 text-xs capitalize text-slate-500">{plan.goal.replace(/_/g, ' ')} &middot; {plan.difficulty} &middot; {plan.duration_weeks} weeks</p>
                {plan.description && <p className="mt-2 text-sm text-slate-600">{plan.description}</p>}
              </div>
              {(plan.schedules || []).length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500"><Calendar className="h-3.5 w-3.5" /> Weekly Schedule</h3>
                  <div className="flex flex-wrap gap-2">
                    {plan.schedules.map((s) => <div key={s.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"><span className="font-semibold capitalize text-slate-900">{s.day_of_week}:</span> {s.session_title} ({s.duration_minutes}m)</div>)}
                  </div>
                </div>
              )}
              {(plan.exercises || []).length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-2">Exercise</th><th className="px-4 py-2">Target</th><th className="px-4 py-2">Sets &times; Reps</th><th className="px-4 py-2">Rest</th></tr></thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">{plan.exercises.map((ex) => <tr key={ex.id}><td className="px-4 py-2 font-semibold text-slate-900">{ex.name}</td><td className="px-4 py-2">{ex.target_muscle_group || '—'}</td><td className="px-4 py-2 font-medium text-blue-700">{ex.sets} &times; {ex.reps}</td><td className="px-4 py-2">{ex.rest_seconds}s</td></tr>)}</tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
