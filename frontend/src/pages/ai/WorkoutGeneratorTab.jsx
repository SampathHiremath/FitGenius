import { useState } from 'react'
import { BookmarkPlus, Loader2, ShieldAlert, Sparkles } from 'lucide-react'
import apiClient from '../../api/client'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500'

export default function WorkoutGeneratorTab() {
  const { success, error: showError } = useNotification()
  const [form, setForm] = useState({
    age: 24,
    fitness_goal: 'muscle_gain',
    experience_level: 'beginner',
    days_per_week: 4,
    workout_duration_minutes: 45,
    equipment: 'Full commercial gym',
    exercise_preferences: '',
  })
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)

  const handleGenerate = async (e) => {
    e.preventDefault()
    setGenerating(true)
    setResult(null)
    try {
      const res = await apiClient.post('/ai/generate-workout/', {
        ...form,
        age: Number(form.age),
        days_per_week: Number(form.days_per_week),
        workout_duration_minutes: Number(form.workout_duration_minutes),
      })
      setResult(res.data)
      success('AI workout plan generated!')
    } catch (err) {
      showError(extractApiError(err, 'Could not generate workout plan.'))
    } finally {
      setGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!result) return
    setSaving(true)
    try {
      await apiClient.post('/ai/saved-workouts/', {
        title: result.title,
        input_parameters: result.input_parameters,
        plan_data: result.plan_data,
        model_name: result.model_name,
      })
      success('Workout plan saved to your account!')
    } catch (err) {
      showError(extractApiError(err, 'Could not save workout plan.'))
    } finally {
      setSaving(false)
    }
  }

  const plan = result?.plan_data

  return (
    <div className="space-y-6">
      <form onSubmit={handleGenerate} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Age</label>
            <input type="number" min={13} max={100} required value={form.age} onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Fitness Goal</label>
            <select value={form.fitness_goal} onChange={(e) => setForm((p) => ({ ...p, fitness_goal: e.target.value }))} className={inputCls}>
              <option value="weight_loss">Weight Loss</option>
              <option value="muscle_gain">Muscle Gain</option>
              <option value="strength">Strength</option>
              <option value="general_fitness">General Fitness</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Experience Level</label>
            <select value={form.experience_level} onChange={(e) => setForm((p) => ({ ...p, experience_level: e.target.value }))} className={inputCls}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Days per Week</label>
            <input type="number" min={1} max={7} required value={form.days_per_week} onChange={(e) => setForm((p) => ({ ...p, days_per_week: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Duration (min)</label>
            <input type="number" min={15} max={180} required value={form.workout_duration_minutes} onChange={(e) => setForm((p) => ({ ...p, workout_duration_minutes: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Available Equipment</label>
            <input required value={form.equipment} onChange={(e) => setForm((p) => ({ ...p, equipment: e.target.value }))} className={inputCls} />
          </div>
        </div>
        <div className="mt-4">
          <label className="mb-1 block text-xs font-medium text-zinc-300">Exercise Preferences / Limitations</label>
          <input placeholder="e.g., prefer dumbbells, avoid heavy overhead pressing" value={form.exercise_preferences} onChange={(e) => setForm((p) => ({ ...p, exercise_preferences: e.target.value }))} className={inputCls} />
        </div>
        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {generating ? 'Generating with Gemini...' : 'Generate Workout Plan'}
          </button>
        </div>
      </form>

      {plan && (
        <section className="space-y-5 rounded-2xl border border-emerald-500/30 bg-zinc-900/60 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">{plan.title}</h2>
              <p className="mt-1 text-sm text-zinc-400">{plan.summary}</p>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
              Save to My Plans
            </button>
          </div>

          <div className="space-y-4">
            {(plan.weekly_schedule || []).map((day, idx) => (
              <div key={idx} className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/60">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-4 py-3">
                  <p className="text-sm font-semibold text-emerald-300">{day.day}</p>
                  <p className="text-xs text-zinc-400">{day.focus} {day.duration_minutes ? `· ${day.duration_minutes} min` : ''}</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-zinc-800/70 text-left text-xs">
                    <thead className="text-zinc-500">
                      <tr>
                        <th className="px-4 py-2">Exercise</th>
                        <th className="px-4 py-2">Target</th>
                        <th className="px-4 py-2">Sets &times; Reps</th>
                        <th className="px-4 py-2">Rest</th>
                        <th className="px-4 py-2">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/50 text-zinc-200">
                      {(day.exercises || []).map((ex, j) => (
                        <tr key={j}>
                          <td className="px-4 py-2 font-semibold text-white">{ex.name}</td>
                          <td className="px-4 py-2 text-zinc-400">{ex.target_muscle}</td>
                          <td className="px-4 py-2 text-emerald-300">{ex.sets} &times; {ex.reps}</td>
                          <td className="px-4 py-2 text-zinc-400">{ex.rest}</td>
                          <td className="px-4 py-2 text-zinc-400">{ex.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>

          {(plan.safety_instructions || []).length > 0 && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs text-amber-200">
              <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-amber-300">
                <ShieldAlert className="h-4 w-4" /> Safety Instructions
              </p>
              <ul className="list-disc space-y-1 pl-5">
                {plan.safety_instructions.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
