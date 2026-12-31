import { useCallback, useEffect, useState } from 'react'
import { Calendar, Dumbbell, Loader2, Plus, Trash2 } from 'lucide-react'
import apiClient from '../../api/client'
import Modal from '../../components/Modal'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500'
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

export default function WorkoutManagementPage() {
  const { success, error: showError } = useNotification()
  const [plans, setPlans] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)
  const [savingPlan, setSavingPlan] = useState(false)
  const [planForm, setPlanForm] = useState({ title: '', description: '', goal: 'general_fitness', difficulty: 'beginner', duration_weeks: 4, assigned_member: '' })
  const [activePlan, setActivePlan] = useState(null)
  const [exerciseForm, setExerciseForm] = useState({ name: '', target_muscle_group: '', sets: 3, reps: '10-12', rest_seconds: 60, notes: '' })
  const [scheduleForm, setScheduleForm] = useState({ day_of_week: 'monday', session_title: '', duration_minutes: 45, notes: '' })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [plansRes, memRes] = await Promise.all([apiClient.get('/workouts/plans/'), apiClient.get('/members/')])
      const loadedPlans = plansRes.data.results || plansRes.data
      setPlans(loadedPlans)
      setMembers(memRes.data.results || memRes.data)
      setActivePlan((prev) => (prev ? loadedPlans.find((p) => p.id === prev.id) || null : null))
    } catch (err) {
      showError(extractApiError(err, 'Failed to load workout plans.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => { loadData() }, [loadData])

  const handleCreatePlan = async (e) => {
    e.preventDefault()
    setSavingPlan(true)
    try {
      await apiClient.post('/workouts/plans/', { ...planForm, duration_weeks: Number(planForm.duration_weeks) || 4, assigned_member: planForm.assigned_member ? Number(planForm.assigned_member) : null })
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
    try {
      await apiClient.post(`/workouts/plans/${activePlan.id}/exercises/`, { ...exerciseForm, sets: Number(exerciseForm.sets) || 3, rest_seconds: Number(exerciseForm.rest_seconds) || 60, order: (activePlan.exercises?.length || 0) + 1 })
      success('Exercise added.')
      setExerciseForm({ name: '', target_muscle_group: '', sets: 3, reps: '10-12', rest_seconds: 60, notes: '' })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not add exercise.'))
    }
  }

  const handleAddSchedule = async (e) => {
    e.preventDefault()
    try {
      await apiClient.post(`/workouts/plans/${activePlan.id}/schedules/`, { ...scheduleForm, duration_minutes: Number(scheduleForm.duration_minutes) || 45 })
      success('Schedule added.')
      setScheduleForm({ day_of_week: 'monday', session_title: '', duration_minutes: 45, notes: '' })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not add schedule.'))
    }
  }

  const handleDelete = async (url, msg) => {
    try {
      await apiClient.delete(url)
      success(msg)
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Delete failed.'))
    }
  }

  if (loading) return <LoadingSpinner label="Loading workout plans..." />

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Workout Management</h1>
          <p className="mt-1 text-sm text-slate-500">Create plans, add exercises &amp; schedules, and assign to members.</p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><Plus className="h-4 w-4" /> New Plan</button>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Dumbbell className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">No workout plans yet</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <div key={plan.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{plan.title}</h2>
                  <p className="mt-0.5 text-xs capitalize text-slate-500">{plan.goal.replace(/_/g, ' ')} &middot; {plan.difficulty} &middot; {plan.duration_weeks} wks</p>
                </div>
                <button type="button" onClick={() => handleDelete(`/workouts/plans/${plan.id}/`, 'Workout plan deleted.')} className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </div>
              {plan.description && <p className="mt-2 text-xs text-slate-600">{plan.description}</p>}
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{plan.exercises?.length || 0} exercises</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{plan.schedules?.length || 0} sessions/wk</span>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-blue-700">{plan.assigned_member_name ? `Assigned: ${plan.assigned_member_name}` : 'Template'}</span>
              </div>
              <button type="button" onClick={() => setActivePlan(plan)} className="mt-4 w-full rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Manage Exercises &amp; Schedule</button>
            </div>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Workout Plan" size="md">
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Title</label><input required value={planForm.title} onChange={(e) => setPlanForm((p) => ({ ...p, title: e.target.value }))} className={inputCls} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Goal</label><select value={planForm.goal} onChange={(e) => setPlanForm((p) => ({ ...p, goal: e.target.value }))} className={inputCls}><option value="general_fitness">General Fitness</option><option value="weight_loss">Weight Loss</option><option value="muscle_gain">Muscle Gain</option><option value="strength">Strength</option><option value="endurance">Endurance</option><option value="flexibility">Flexibility</option></select></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Difficulty</label><select value={planForm.difficulty} onChange={(e) => setPlanForm((p) => ({ ...p, difficulty: e.target.value }))} className={inputCls}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Duration (Weeks)</label><input type="number" min={1} value={planForm.duration_weeks} onChange={(e) => setPlanForm((p) => ({ ...p, duration_weeks: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Assign Member</label><select value={planForm.assigned_member} onChange={(e) => setPlanForm((p) => ({ ...p, assigned_member: e.target.value }))} className={inputCls}><option value="">Template (Unassigned)</option>{members.map((m) => <option key={m.id} value={m.id}>{m.user.full_name} ({m.member_code})</option>)}</select></div>
          </div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Description</label><textarea rows={2} value={planForm.description} onChange={(e) => setPlanForm((p) => ({ ...p, description: e.target.value }))} className={inputCls} /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700">Cancel</button>
            <button type="submit" disabled={savingPlan} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{savingPlan && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Create Plan</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(activePlan)} onClose={() => setActivePlan(null)} title={activePlan?.title || 'Workout Plan'} size="xl">
        {activePlan && (
          <div className="space-y-6">
            <section className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Dumbbell className="h-4 w-4 text-slate-600" /> Exercises ({activePlan.exercises?.length || 0})</h3>
              <ul className="space-y-2">
                {(activePlan.exercises || []).map((ex) => (
                  <li key={ex.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
                    <div><p className="font-semibold text-slate-900">{ex.name}</p><p className="text-slate-500">{ex.sets} sets &times; {ex.reps} &middot; Rest {ex.rest_seconds}s{ex.target_muscle_group ? ` · ${ex.target_muscle_group}` : ''}</p></div>
                    <button type="button" onClick={() => handleDelete(`/workouts/exercises/${ex.id}/`, 'Exercise removed.')} className="text-slate-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
              <form onSubmit={handleAddExercise} className="grid gap-2 sm:grid-cols-6">
                <input required placeholder="Exercise name" value={exerciseForm.name} onChange={(e) => setExerciseForm((p) => ({ ...p, name: e.target.value }))} className={`${inputCls} sm:col-span-2`} />
                <input placeholder="Muscle" value={exerciseForm.target_muscle_group} onChange={(e) => setExerciseForm((p) => ({ ...p, target_muscle_group: e.target.value }))} className={inputCls} />
                <input type="number" min={1} placeholder="Sets" value={exerciseForm.sets} onChange={(e) => setExerciseForm((p) => ({ ...p, sets: e.target.value }))} className={inputCls} />
                <input placeholder="Reps" value={exerciseForm.reps} onChange={(e) => setExerciseForm((p) => ({ ...p, reps: e.target.value }))} className={inputCls} />
                <button type="submit" className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700">Add</button>
              </form>
            </section>
            <section className="space-y-3 border-t border-slate-200 pt-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900"><Calendar className="h-4 w-4 text-slate-600" /> Weekly Schedule ({activePlan.schedules?.length || 0})</h3>
              <ul className="space-y-2">
                {(activePlan.schedules || []).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
                    <div><p className="font-semibold text-slate-900">{s.session_title}</p><p className="capitalize text-slate-500">{s.day_of_week} &middot; {s.duration_minutes} min</p></div>
                    <button type="button" onClick={() => handleDelete(`/workouts/schedules/${s.id}/`, 'Schedule removed.')} className="text-slate-400 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ul>
              <form onSubmit={handleAddSchedule} className="grid gap-2 sm:grid-cols-5">
                <select value={scheduleForm.day_of_week} onChange={(e) => setScheduleForm((p) => ({ ...p, day_of_week: e.target.value }))} className={inputCls}>{DAYS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
                <input required placeholder="Session title" value={scheduleForm.session_title} onChange={(e) => setScheduleForm((p) => ({ ...p, session_title: e.target.value }))} className={`${inputCls} sm:col-span-2`} />
                <input type="number" min={5} placeholder="Minutes" value={scheduleForm.duration_minutes} onChange={(e) => setScheduleForm((p) => ({ ...p, duration_minutes: e.target.value }))} className={inputCls} />
                <button type="submit" className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">Add</button>
              </form>
            </section>
          </div>
        )}
      </Modal>
    </div>
  )
}
