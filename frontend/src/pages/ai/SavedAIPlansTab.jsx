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
      const [wRes, nRes] = await Promise.all([apiClient.get('/ai/saved-workouts/'), apiClient.get('/ai/saved-nutrition/')])
      setWorkouts(wRes.data.results || wRes.data)
      setNutrition(nRes.data.results || nRes.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load saved AI plans.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => { loadData() }, [loadData])

  const handleDelete = async (type, id) => {
    try {
      await apiClient.delete(type === 'workout' ? `/ai/saved-workouts/${id}/` : `/ai/saved-nutrition/${id}/`)
      success('Saved plan deleted.')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not delete plan.'))
    }
  }

  if (loading) return <LoadingSpinner label="Loading saved AI plans..." />

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Dumbbell className="h-4 w-4 text-slate-600" /> Saved Workout Plans ({workouts.length})</h2>
        {workouts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">No saved workout plans yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {workouts.map((w) => (
              <div key={w.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-semibold text-slate-900">{w.title}</p><p className="mt-1 text-xs text-slate-500">{new Date(w.created_at).toLocaleDateString()} &middot; {w.model_name}</p></div>
                  <button type="button" onClick={() => handleDelete('workout', w.id)} className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
                <button type="button" onClick={() => setInspecting({ type: 'workout', item: w })} className="mt-4 w-full rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">View Plan</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Utensils className="h-4 w-4 text-slate-600" /> Saved Nutrition Plans ({nutrition.length})</h2>
        {nutrition.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">No saved nutrition plans yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {nutrition.map((n) => (
              <div key={n.id} className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="font-semibold text-slate-900">{n.title}</p><p className="mt-1 text-xs text-slate-500">{new Date(n.created_at).toLocaleDateString()} &middot; {n.model_name}</p></div>
                  <button type="button" onClick={() => handleDelete('nutrition', n.id)} className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
                <button type="button" onClick={() => setInspecting({ type: 'nutrition', item: n })} className="mt-4 w-full rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">View Plan</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <Modal open={Boolean(inspecting)} onClose={() => setInspecting(null)} title={inspecting?.item?.title || 'Saved Plan'} size="xl">
        {inspecting?.type === 'workout' && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">{inspecting.item.plan_data?.summary}</p>
            {(inspecting.item.plan_data?.weekly_schedule || []).map((day, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">{day.day} — {day.focus}</p>
                <ul className="mt-2 space-y-1 text-xs text-slate-700">{(day.exercises || []).map((ex, j) => <li key={j}>{ex.name}: {ex.sets} &times; {ex.reps} (Rest {ex.rest})</li>)}</ul>
              </div>
            ))}
          </div>
        )}
        {inspecting?.type === 'nutrition' && (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">{inspecting.item.plan_data?.summary}</p>
            {['breakfast', 'lunch', 'dinner', 'snacks'].map((sec) => (
              <div key={sec} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold capitalize text-slate-900">{sec}</p>
                <ul className="mt-2 space-y-1 text-xs text-slate-700">{(inspecting.item.plan_data?.meals?.[sec] || []).map((m, j) => <li key={j}><span className="font-semibold text-slate-900">{m.name}:</span> {m.description}</li>)}</ul>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
