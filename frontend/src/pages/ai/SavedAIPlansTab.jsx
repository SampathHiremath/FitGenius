import { useCallback, useEffect, useState } from 'react'
import { Dumbbell, Trash2, Utensils } from 'lucide-react'
import apiClient from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'
import Modal from '../../components/Modal'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function SavedAIPlansTab() {
  const { success, error: showError } = useNotification()
  const [workouts, setWorkouts] = useState([])
  const [nutrition, setNutrition] = useState([])
  const [loading, setLoading] = useState(true)
  const [inspecting, setInspecting] = useState(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [wRes, nRes] = await Promise.all([
        apiClient.get('/ai/saved-workouts/'),
        apiClient.get('/ai/saved-nutrition/'),
      ])
      setWorkouts(wRes.data.results || wRes.data)
      setNutrition(nRes.data.results || nRes.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load saved AI plans.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleDelete = async (type, id) => {
    try {
      const url = type === 'workout' ? `/ai/saved-workouts/${id}/` : `/ai/saved-nutrition/${id}/`
      await apiClient.delete(url)
      success('Saved plan deleted.')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not delete plan.'))
    }
  }

  if (loading) return <LoadingSpinner label="Loading saved AI plans..." />

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <Dumbbell className="h-4 w-4 text-emerald-400" /> Saved Workout Plans ({workouts.length})
        </h2>
        {workouts.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
            No saved workout plans yet. Generate one in the Workout Generator tab.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {workouts.map((w) => (
              <div key={w.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-white">{w.title}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {new Date(w.created_at).toLocaleDateString()} &middot; {w.model_name}
                    </p>
                  </div>
                  <button type="button" onClick={() => handleDelete('workout', w.id)} className="text-zinc-500 hover:text-rose-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setInspecting({ type: 'workout', item: w })}
                  className="mt-4 w-full rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  View Plan
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <Utensils className="h-4 w-4 text-sky-400" /> Saved Nutrition Plans ({nutrition.length})
        </h2>
        {nutrition.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
            No saved nutrition plans yet. Generate one in the Nutrition Assistant tab.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {nutrition.map((n) => (
              <div key={n.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-white">{n.title}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {new Date(n.created_at).toLocaleDateString()} &middot; {n.model_name}
                    </p>
                  </div>
                  <button type="button" onClick={() => handleDelete('nutrition', n.id)} className="text-zinc-500 hover:text-rose-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setInspecting({ type: 'nutrition', item: n })}
                  className="mt-4 w-full rounded-xl border border-sky-500/30 bg-sky-500/10 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/20"
                >
                  View Plan
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={inspecting?.item?.title || 'Saved Plan'}
        size="xl"
      >
        {inspecting?.type === 'workout' && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">{inspecting.item.plan_data?.summary}</p>
            {(inspecting.item.plan_data?.weekly_schedule || []).map((day, idx) => (
              <div key={idx} className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                <p className="text-sm font-semibold text-emerald-300">{day.day} — {day.focus}</p>
                <ul className="mt-2 space-y-1 text-xs text-zinc-300">
                  {(day.exercises || []).map((ex, j) => (
                    <li key={j}>{ex.name}: {ex.sets} &times; {ex.reps} (Rest {ex.rest})</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
        {inspecting?.type === 'nutrition' && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">{inspecting.item.plan_data?.summary}</p>
            {['breakfast', 'lunch', 'dinner', 'snacks'].map((sec) => (
              <div key={sec} className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                <p className="text-sm font-semibold capitalize text-sky-300">{sec}</p>
                <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
                  {(inspecting.item.plan_data?.meals?.[sec] || []).map((m, j) => (
                    <li key={j}><span className="font-semibold text-white">{m.name}:</span> {m.description}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
