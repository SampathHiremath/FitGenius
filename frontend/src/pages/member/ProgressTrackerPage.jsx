import { useCallback, useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Activity, Dumbbell, Loader2, Plus, Scale, TrendingUp } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatCard from '../../components/StatCard'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500'

export default function ProgressTrackerPage() {
  const { success, error: showError } = useNotification()
  const [summary, setSummary] = useState(null)
  const [logs, setLogs] = useState([])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ workout_plan: '', workout_date: new Date().toISOString().slice(0, 10), duration_minutes: 45, body_weight_kg: '', completed: true, notes: '' })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [sumRes, logRes, planRes] = await Promise.all([apiClient.get('/workouts/progress/summary/'), apiClient.get('/workouts/progress/'), apiClient.get('/workouts/plans/')])
      setSummary(sumRes.data)
      setLogs(logRes.data.results || logRes.data)
      setPlans(planRes.data.results || planRes.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load progress.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => { loadData() }, [loadData])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiClient.post('/workouts/progress/', { workout_plan: form.workout_plan ? Number(form.workout_plan) : null, workout_date: form.workout_date, duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null, body_weight_kg: form.body_weight_kg === '' ? null : form.body_weight_kg, completed: form.completed, notes: form.notes })
      success('Progress logged!')
      setOpen(false)
      setForm({ workout_plan: '', workout_date: new Date().toISOString().slice(0, 10), duration_minutes: 45, body_weight_kg: '', completed: true, notes: '' })
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not log progress.'))
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'date', label: 'Date', render: (l) => <span className="text-xs font-medium text-slate-900">{l.workout_date}</span> },
    { key: 'plan', label: 'Plan', render: (l) => <span className="text-xs text-slate-700">{l.workout_plan_title || 'General Workout'}</span> },
    { key: 'duration', label: 'Duration', render: (l) => <span className="text-xs text-slate-600">{l.duration_minutes ? `${l.duration_minutes} min` : '—'}</span> },
    { key: 'weight', label: 'Body Weight', render: (l) => <span className="text-xs font-medium text-slate-900">{l.body_weight_kg ? `${l.body_weight_kg} kg` : '—'}</span> },
    { key: 'notes', label: 'Notes', render: (l) => <span className="text-xs text-slate-500">{l.notes || '—'}</span> },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-slate-900">Fitness Progress</h1><p className="mt-1 text-sm text-slate-500">Track completed workouts, weight trends, and consistency.</p></div>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><Plus className="h-4 w-4" /> Log Workout / Weight</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Dumbbell} label="Completed Workouts" value={summary?.total_workouts_completed ?? '—'} />
        <StatCard icon={Activity} label="This Month" value={summary?.this_month_workouts ?? '—'} />
        <StatCard icon={Scale} label="Latest Weight" value={summary?.latest_weight_kg != null ? `${summary.latest_weight_kg} kg` : '—'} />
        <StatCard icon={TrendingUp} label="Weight Change" value={summary?.weight_change_kg != null ? `${summary.weight_change_kg > 0 ? '+' : ''}${summary.weight_change_kg} kg` : '—'} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Body Weight Trend (kg)</h2>
          {summary?.weight_trend?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summary.weight_trend}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="weight_kg" stroke="#2563eb" strokeWidth={2} dot={{ fill: '#2563eb' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-xs text-slate-500">Log your body weight to visualize your trend.</p>}
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Weekly Completed Workouts</h2>
          {summary?.weekly_workouts?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.weekly_workouts}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis dataKey="week" stroke="#64748b" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 8 }} />
                  <Bar dataKey="workouts" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-16 text-center text-xs text-slate-500">Log workouts to see weekly consistency.</p>}
        </section>
      </div>
      <DataTable columns={columns} rows={logs} loading={loading} emptyTitle="No progress logs yet" emptyDescription="Click Log Workout / Weight to record your first session." />
      <Modal open={open} onClose={() => setOpen(false)} title="Log Workout & Progress" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Workout Date</label><input required type="date" value={form.workout_date} onChange={(e) => setForm((p) => ({ ...p, workout_date: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Body Weight (kg)</label><input type="number" step="0.1" min="20" value={form.body_weight_kg} onChange={(e) => setForm((p) => ({ ...p, body_weight_kg: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Workout Plan</label><select value={form.workout_plan} onChange={(e) => setForm((p) => ({ ...p, workout_plan: e.target.value }))} className={inputCls}><option value="">General</option>{plans.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Duration (min)</label><input type="number" min="1" value={form.duration_minutes} onChange={(e) => setForm((p) => ({ ...p, duration_minutes: e.target.value }))} className={inputCls} /></div>
          </div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Notes</label><textarea rows={2} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} className={inputCls} /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save Log</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
