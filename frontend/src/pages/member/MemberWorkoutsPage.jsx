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
    apiClient
      .get('/workouts/plans/')
      .then((res) => setPlans(res.data.results || res.data))
      .catch((err) => showError(extractApiError(err, 'Failed to load workout plans.')))
      .finally(() => setLoading(false))
  }, [showError])

  if (loading) return <LoadingSpinner label="Loading your assigned workouts..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">My Workout Plans</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Routines assigned to you by your trainer or gym administration.
          </p>
        </div>
        <Link
          to="/member/progress"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          Log Workout Progress <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
          <Dumbbell className="mx-auto h-8 w-8 text-zinc-600" />
          <p className="mt-3 text-sm font-semibold text-zinc-300">No assigned workout plans yet</p>
          <p className="mt-1 text-xs text-zinc-500">Your trainer will assign a personalized plan here.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {plans.map((plan) => (
            <section key={plan.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-white">{plan.title}</h2>
                <p className="mt-1 text-xs capitalize text-emerald-300">
                  {plan.goal.replace(/_/g, ' ')} &middot; {plan.difficulty} &middot; {plan.duration_weeks} weeks
                  {plan.created_by_name ? ` · Coach: ${plan.created_by_name}` : ''}
                </p>
                {plan.description && (
                  <p className="mt-2 text-sm text-zinc-400">{plan.description}</p>
                )}
              </div>

              {(plan.schedules || []).length > 0 && (
                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    <Calendar className="h-3.5 w-3.5 text-sky-400" /> Weekly Schedule
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {plan.schedules.map((s) => (
                      <div key={s.id} className="rounded-xl border border-zinc-800 bg-zinc-950/70 px-3 py-2 text-xs">
                        <span className="font-semibold capitalize text-sky-300">{s.day_of_week}:</span>{' '}
                        <span className="text-zinc-200">{s.session_title}</span> ({s.duration_minutes}m)
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(plan.exercises || []).length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-zinc-800">
                  <table className="min-w-full divide-y divide-zinc-800 text-left text-xs">
                    <thead className="bg-zinc-950 text-zinc-400">
                      <tr>
                        <th className="px-4 py-2.5">Exercise</th>
                        <th className="px-4 py-2.5">Target Muscle</th>
                        <th className="px-4 py-2.5">Sets &times; Reps</th>
                        <th className="px-4 py-2.5">Rest</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70 text-zinc-200">
                      {plan.exercises.map((ex) => (
                        <tr key={ex.id}>
                          <td className="px-4 py-2.5 font-semibold text-white">{ex.name}</td>
                          <td className="px-4 py-2.5 text-zinc-400">{ex.target_muscle_group || '—'}</td>
                          <td className="px-4 py-2.5 text-emerald-300">{ex.sets} &times; {ex.reps}</td>
                          <td className="px-4 py-2.5 text-zinc-400">{ex.rest_seconds}s</td>
                        </tr>
                      ))}
                    </tbody>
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
