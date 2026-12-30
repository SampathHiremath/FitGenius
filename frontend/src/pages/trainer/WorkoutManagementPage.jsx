import { useCallback, useEffect, useState } from 'react'
import { Calendar, Dumbbell, Loader2, Plus, Trash2 } from 'lucide-react'
import apiClient from '../../api/client'
import Modal from '../../components/Modal'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500'

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

export default function WorkoutManagementPage() {
  const { success, error: showError } = useNotification()
  const [plans, setPlans] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  const [createOpen, setCreateOpen] = useState(false)
  const [savingPlan, setSavingPlan] = useState(false)
  const [planForm, setPlanForm] = useState({
    title: '',
    description: '',
    goal: 'general_fitness',
    difficulty: 'beginner',
    duration_weeks: 4,
    assigned_member: '',
  })

  const [activePlan, setActivePlan] = useState(null)
  const [exerciseForm, setExerciseForm] = useState({
    name: '', target_muscle_group: '', sets: 3, reps: '10-12', rest_seconds: 60, notes: '',
  })
  const [scheduleForm, setScheduleForm] = useState({
    day_of_week: 'monday', session_title: '', duration_minutes: 45, notes: '',
  })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [plansRes, memRes] = await Promise.all([
        apiClient.get('/workouts/plans/'),
        apiClient.get('/members/'),
      ])
      const loadedPlans = plansRes.data.results || plansRes.data
      setPlans(loadedPlans)
      setMembers(memRes.data.results || memRes.data)
      setActivePlan((prev) =>
        prev ? loadedPlans.find((p) => p.id === prev.id) || null : null
      )
    } catch (err) {
      showError(extractApiError(err, 'Failed to load workout plans.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCreatePlan = async (e) => {
    e.preventDefault()
    setSavingPlan(true)
    try {
      await apiClient.post('/workouts/plans/', {
        ...planForm,
        duration_weeks: Number(planForm.duration_weeks) || 4,
        assigned_member: planForm.assigned_member ? Number(planForm.assigned_member) : null,
      })
      success('Workout plan created.')
      setCreateOpen(false)
      setPlanForm({ title: '', description: '', goal: 'general_fitness', difficulty: 'beginner', duration_weeks: 4, assigned_member: '' })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not create workout plan.'))
    } finally {
      setSavingPlan(false)
    }
  }

  const handleAddExercise = async (e) => {
    e.preventDefault()
    if (!activePlan) return
    try {
      await apiClient.post(`/workouts/plans/${activePlan.id}/exercises/`, {
        ...exerciseForm,
        sets: Number(exerciseForm.sets) || 3,
        rest_seconds: Number(exerciseForm.rest_seconds) || 60,
        order: (activePlan.exercises?.length || 0) + 1,
      })
      success('Exercise added.')
      setExerciseForm({ name: '', target_muscle_group: '', sets: 3, reps: '10-12', rest_seconds: 60, notes: '' })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not add exercise.'))
    }
  }

  const handleDeleteExercise = async (id) => {
    try {
      await apiClient.delete(`/workouts/exercises/${id}/`)
      success('Exercise removed.')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not delete exercise.'))
    }
  }

  const handleAddSchedule = async (e) => {
    e.preventDefault()
    if (!activePlan) return
    try {
      await apiClient.post(`/workouts/plans/${activePlan.id}/schedules/`, {
        ...scheduleForm,
        duration_minutes: Number(scheduleForm.duration_minutes) || 45,
      })
      success('Schedule added.')
      setScheduleForm({ day_of_week: 'monday', session_title: '', duration_minutes: 45, notes: '' })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not add schedule.'))
    }
  }

  const handleDeleteSchedule = async (id) => {
    try {
      await apiClient.delete(`/workouts/schedules/${id}/`)
      success('Schedule removed.')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not delete schedule.'))
    }
  }

  const handleDeletePlan = async (id) => {
    try {
      await apiClient.delete(`/workouts/plans/${id}/`)
      success('Workout plan deleted.')
      if (activePlan?.id === id) setActivePlan(null)
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not delete plan.'))
    }
  }

  if (loading) return <LoadingSpinner label="Loading workout plans..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Workout Management</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Create plans, attach exercises &amp; weekly schedules, and assign to members.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" /> New Workout Plan
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
          <Dumbbell className="mx-auto h-8 w-8 text-zinc-600" />
          <p className="mt-3 text-sm font-semibold text-zinc-300">No workout plans yet</p>
          <p className="mt-1 text-xs text-zinc-500">Click New Workout Plan to build your first routine.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <div key={plan.id} className="flex flex-col rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white">{plan.title}</h2>
                  <p className="mt-0.5 text-xs capitalize text-emerald-300">
                    {plan.goal.replace(/_/g, ' ')} &middot; {plan.difficulty} &middot; {plan.duration_weeks} wks
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePlan(plan.id)}
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300"
                  title="Delete Plan"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {plan.description && (
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">{plan.description}</p>
              )}
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-zinc-300">
                <span className="rounded-full bg-zinc-800 px-2.5 py-0.5">
                  {plan.exercises?.length || 0} exercises
                </span>
                <span className="rounded-full bg-zinc-800 px-2.5 py-0.5">
                  {plan.schedules?.length || 0} sessions/wk
                </span>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
                  {plan.assigned_member_name ? `Assigned: ${plan.assigned_member_name}` : 'Template'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePlan(plan)}
                className="mt-4 w-full rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
              >
                Manage Exercises &amp; Schedule
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Plan Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Workout Plan" size="md">
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Title</label>
            <input required value={planForm.title} onChange={(e) => setPlanForm((p) => ({ ...p, title: e.target.value }))} className={inputCls} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Goal</label>
              <select value={planForm.goal} onChange={(e) => setPlanForm((p) => ({ ...p, goal: e.target.value }))} className={inputCls}>
                <option value="general_fitness">General Fitness</option>
                <option value="weight_loss">Weight Loss</option>
                <option value="muscle_gain">Muscle Gain</option>
                <option value="strength">Strength</option>
                <option value="endurance">Endurance</option>
                <option value="flexibility">Flexibility</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Difficulty</label>
              <select value={planForm.difficulty} onChange={(e) => setPlanForm((p) => ({ ...p, difficulty: e.target.value }))} className={inputCls}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Duration (Weeks)</label>
              <input type="number" min={1} value={planForm.duration_weeks} onChange={(e) => setPlanForm((p) => ({ ...p, duration_weeks: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Assign Member</label>
              <select value={planForm.assigned_member} onChange={(e) => setPlanForm((p) => ({ ...p, assigned_member: e.target.value }))} className={inputCls}>
                <option value="">Template (Unassigned)</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.user.full_name} ({m.member_code})</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Description</label>
            <textarea rows={2} value={planForm.description} onChange={(e) => setPlanForm((p) => ({ ...p, description: e.target.value }))} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300">Cancel</button>
            <button type="submit" disabled={savingPlan} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60">
              {savingPlan && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Create Plan
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Exercises & Schedules Modal */}
      <Modal
        open={Boolean(activePlan)}
        onClose={() => setActivePlan(null)}
        title={activePlan?.title || 'Workout Plan'}
        subtitle={activePlan?.assigned_member_name ? `Assigned to ${activePlan.assigned_member_name}` : 'Unassigned template'}
        size="xl"
      >
        {activePlan && (
          <div className="space-y-7">
            <section className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Dumbbell className="h-4 w-4 text-emerald-400" /> Exercises ({activePlan.exercises?.length || 0})
              </h3>
              <ul className="space-y-2">
                {(activePlan.exercises || []).map((ex) => (
                  <li key={ex.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-white">{ex.name}</p>
                      <p className="text-zinc-400">
                        {ex.sets} sets &times; {ex.reps} &middot; Rest {ex.rest_seconds}s
                        {ex.target_muscle_group ? ` · ${ex.target_muscle_group}` : ''}
                      </p>
                    </div>
                    <button type="button" onClick={() => handleDeleteExercise(ex.id)} className="text-zinc-500 hover:text-rose-300">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <form onSubmit={handleAddExercise} className="grid gap-2.5 sm:grid-cols-6">
                <input required placeholder="Exercise name" value={exerciseForm.name} onChange={(e) => setExerciseForm((p) => ({ ...p, name: e.target.value }))} className={`${inputCls} sm:col-span-2`} />
                <input placeholder="Muscle" value={exerciseForm.target_muscle_group} onChange={(e) => setExerciseForm((p) => ({ ...p, target_muscle_group: e.target.value }))} className={inputCls} />
                <input type="number" min={1} placeholder="Sets" value={exerciseForm.sets} onChange={(e) => setExerciseForm((p) => ({ ...p, sets: e.target.value }))} className={inputCls} />
                <input placeholder="Reps" value={exerciseForm.reps} onChange={(e) => setExerciseForm((p) => ({ ...p, reps: e.target.value }))} className={inputCls} />
                <button type="submit" className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400">Add</button>
              </form>
            </section>

            <section className="space-y-3 border-t border-zinc-800 pt-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Calendar className="h-4 w-4 text-sky-400" /> Weekly Schedule ({activePlan.schedules?.length || 0})
              </h3>
              <ul className="space-y-2">
                {(activePlan.schedules || []).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-white">{s.session_title}</p>
                      <p className="capitalize text-zinc-400">{s.day_of_week} &middot; {s.duration_minutes} min</p>
                    </div>
                    <button type="button" onClick={() => handleDeleteSchedule(s.id)} className="text-zinc-500 hover:text-rose-300">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <form onSubmit={handleAddSchedule} className="grid gap-2.5 sm:grid-cols-5">
                <select value={scheduleForm.day_of_week} onChange={(e) => setScheduleForm((p) => ({ ...p, day_of_week: e.target.value }))} className={inputCls}>
                  {DAYS.map((d) => <option key={d} value={d} className="capitalize">{d}</option>)}
                </select>
                <input required placeholder="Session title" value={scheduleForm.session_title} onChange={(e) => setScheduleForm((p) => ({ ...p, session_title: e.target.value }))} className={`${inputCls} sm:col-span-2`} />
                <input type="number" min={5} placeholder="Minutes" value={scheduleForm.duration_minutes} onChange={(e) => setScheduleForm((p) => ({ ...p, duration_minutes: e.target.value }))} className={inputCls} />
                <button type="submit" className="rounded-xl bg-sky-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-sky-400">Add</button>
              </form>
            </section>
          </div>
        )}
      </Modal>
    </div>
  )
}
