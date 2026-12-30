import { useCallback, useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, Dumbbell, Loader2, Plus, Scale, TrendingUp } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatCard from '../../components/StatCard'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const inputCls =
  'w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2 text-sm text-white outline-none focus:border-emerald-500'

export default function ProgressTrackerPage() {
  const { success, error: showError } = useNotification()
  const [summary, setSummary] = useState(null)
  const [logs, setLogs] = useState([])
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)

  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    workout_plan: '',
    workout_date: new Date().toISOString().slice(0, 10),
    duration_minutes: 45,
    body_weight_kg: '',
    completed: true,
    notes: '',
  })

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [sumRes, logRes, planRes] = await Promise.all([
        apiClient.get('/workouts/progress/summary/'),
        apiClient.get('/workouts/progress/'),
        apiClient.get('/workouts/plans/'),
      ])
      setSummary(sumRes.data)
      setLogs(logRes.data.results || logRes.data)
      setPlans(planRes.data.results || planRes.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load fitness progress.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await apiClient.post('/workouts/progress/', {
        workout_plan: form.workout_plan ? Number(form.workout_plan) : null,
        workout_date: form.workout_date,
        duration_minutes: form.duration_minutes ? Number(form.duration_minutes) : null,
        body_weight_kg: form.body_weight_kg === '' ? null : form.body_weight_kg,
        completed: form.completed,
        notes: form.notes,
      })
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
    { key: 'date', label: 'Date', render: (l) => <span className="text-xs text-white">{l.workout_date}</span> },
    { key: 'plan', label: 'Plan', render: (l) => <span className="text-xs text-zinc-300">{l.workout_plan_title || 'General Workout'}</span> },
    { key: 'duration', label: 'Duration', render: (l) => <span className="text-xs text-zinc-400">{l.duration_minutes ? `${l.duration_minutes} min` : '—'}</span> },
    { key: 'weight', label: 'Body Weight', render: (l) => <span className="text-xs text-emerald-300">{l.body_weight_kg ? `${l.body_weight_kg} kg` : '—'}</span> },
    { key: 'notes', label: 'Notes', render: (l) => <span className="text-xs text-zinc-400">{l.notes || '—'}</span> },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Fitness Progress</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Track completed workouts, body weight trends, and weekly consistency.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" /> Log Workout / Weight
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Dumbbell} label="Completed Workouts" value={summary?.total_workouts_completed ?? '—'} />
        <StatCard icon={Activity} label="This Month" value={summary?.this_month_workouts ?? '—'} accent="sky" />
        <StatCard icon={Scale} label="Latest Weight" value={summary?.latest_weight_kg != null ? `${summary.latest_weight_kg} kg` : '—'} accent="amber" />
        <StatCard
          icon={TrendingUp}
          label="Weight Change"
          value={
            summary?.weight_change_kg != null
              ? `${summary.weight_change_kg > 0 ? '+' : ''}${summary.weight_change_kg} kg`
              : '—'
          }
          accent="emerald"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
          <h2 className="mb-4 text-sm font-semibold text-white">Body Weight Trend (kg)</h2>
          {summary?.weight_trend?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={summary.weight_trend}>
                  <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                  <YAxis stroke="#71717a" fontSize={11} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 12 }}
                  />
                  <Line type="monotone" dataKey="weight_kg" stroke="#10b981" strokeWidth={2.5} dot={{ fill: '#10b981' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-zinc-500">Log your body weight to visualize your trend.</p>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
          <h2 className="mb-4 text-sm font-semibold text-white">Weekly Completed Workouts</h2>
          {summary?.weekly_workouts?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.weekly_workouts}>
                  <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
                  <XAxis dataKey="week" stroke="#71717a" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#71717a" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: 12 }}
                  />
                  <Bar dataKey="workouts" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-zinc-500">Log workouts to see weekly consistency.</p>
          )}
        </section>
      </div>

      <DataTable
        columns={columns}
        rows={logs}
        loading={loading}
        emptyTitle="No progress logs yet"
        emptyDescription="Click Log Workout / Weight to record your first session."
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Log Workout & Progress" size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Workout Date</label>
              <input required type="date" value={form.workout_date} onChange={(e) => setForm((p) => ({ ...p, workout_date: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Body Weight (kg)</label>
              <input type="number" step="0.1" min="20" placeholder="Optional" value={form.body_weight_kg} onChange={(e) => setForm((p) => ({ ...p, body_weight_kg: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Workout Plan</label>
              <select value={form.workout_plan} onChange={(e) => setForm((p) => ({ ...p, workout_plan: e.target.value }))} className={inputCls}>
                <option value="">General / Unlinked</option>
                {plans.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Duration (min)</label>
              <input type="number" min="1" value={form.duration_minutes} onChange={(e) => setForm((p) => ({ ...p, duration_minutes: e.target.value }))} className={inputCls} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-300">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="New PR, energy level, soreness..." className={inputCls} />
          </div>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60">
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save Log
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
