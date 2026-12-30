import { useState } from 'react'
import { BookmarkPlus, Loader2, Sparkles, Utensils } from 'lucide-react'
import apiClient from '../../api/client'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500'

export default function NutritionGeneratorTab() {
  const { success, error: showError } = useNotification()
  const [form, setForm] = useState({
    fitness_goal: 'muscle_gain',
    dietary_preference: 'non_vegetarian',
    food_allergies: '',
    food_preferences: '',
    activity_level: 'moderately_active',
  })
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)

  const handleGenerate = async (e) => {
    e.preventDefault()
    setGenerating(true)
    setResult(null)
    try {
      const res = await apiClient.post('/ai/generate-nutrition/', form)
      setResult(res.data)
      success('Meal suggestions generated!')
    } catch (err) {
      showError(extractApiError(err, 'Could not generate nutrition plan.'))
    } finally {
      setGenerating(false)
    }
  }

  const handleSave = async () => {
    if (!result) return
    setSaving(true)
    try {
      await apiClient.post('/ai/saved-nutrition/', {
        title: result.title,
        input_parameters: result.input_parameters,
        plan_data: result.plan_data,
        model_name: result.model_name,
      })
      success('Nutrition plan saved to your account!')
    } catch (err) {
      showError(extractApiError(err, 'Could not save nutrition plan.'))
    } finally {
      setSaving(false)
    }
  }

  const plan = result?.plan_data
  const mealSections = ['breakfast', 'lunch', 'dinner', 'snacks']

  return (
    <div className="space-y-6">
      <form onSubmit={handleGenerate} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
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
            <label className="mb-1 block text-xs font-medium text-zinc-300">Dietary Preference</label>
            <select value={form.dietary_preference} onChange={(e) => setForm((p) => ({ ...p, dietary_preference: e.target.value }))} className={inputCls}>
              <option value="vegetarian">Vegetarian</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Daily Activity Level</label>
            <select value={form.activity_level} onChange={(e) => setForm((p) => ({ ...p, activity_level: e.target.value }))} className={inputCls}>
              <option value="sedentary">Sedentary</option>
              <option value="lightly_active">Lightly Active</option>
              <option value="moderately_active">Moderately Active</option>
              <option value="very_active">Very Active</option>
            </select>
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Food Allergies / Avoidances</label>
            <input placeholder="e.g., peanuts, lactose, shellfish" value={form.food_allergies} onChange={(e) => setForm((p) => ({ ...p, food_allergies: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">General Food Preferences</label>
            <input placeholder="e.g., Indian meals, quick prep, oats" value={form.food_preferences} onChange={(e) => setForm((p) => ({ ...p, food_preferences: e.target.value }))} className={inputCls} />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {generating ? 'Generating with Gemini...' : 'Generate Meal Suggestions'}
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

          <div className="grid gap-4 md:grid-cols-2">
            {mealSections.map((section) => (
              <div key={section} className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold capitalize text-emerald-300">
                  <Utensils className="h-4 w-4" /> {section}
                </h3>
                <ul className="space-y-2.5 text-xs">
                  {(plan.meals?.[section] || []).map((item, idx) => (
                    <li key={idx} className="rounded-lg border border-zinc-800/70 bg-zinc-900/60 p-3">
                      <p className="font-semibold text-white">{item.name}</p>
                      <p className="mt-1 text-zinc-400">{item.description}</p>
                      {item.key_nutrients && (
                        <p className="mt-1 text-emerald-400/90">{item.key_nutrients}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {(plan.general_guidance || []).length > 0 && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-xs text-zinc-300">
              <p className="mb-1.5 font-semibold text-white">General Nutritional Guidance</p>
              <ul className="list-disc space-y-1 pl-5">
                {plan.general_guidance.map((g, i) => <li key={i}>{g}</li>)}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
