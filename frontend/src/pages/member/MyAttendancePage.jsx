import { useCallback, useEffect, useState } from 'react'
import { CalendarCheck2, CheckCircle2, Loader2, LogIn, LogOut } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import StatCard from '../../components/StatCard'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function MyAttendancePage() {
  const { success, error: showError } = useNotification()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiClient.get('/attendance/my-attendance/')
      setData(res.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load attendance.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleCheckIn = async () => {
    setBusy(true)
    try {
      await apiClient.post('/attendance/check-in/', {})
      success('Checked in! Have a great workout.')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not check in.'))
    } finally {
      setBusy(false)
    }
  }

  const handleCheckOut = async () => {
    setBusy(true)
    try {
      await apiClient.post('/attendance/check-out/', {})
      success('Checked out successfully.')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Could not check out.'))
    } finally {
      setBusy(false)
    }
  }

  const active = data?.active_session

  const columns = [
    { key: 'date', label: 'Date', render: (r) => <span className="text-xs text-white">{r.date}</span> },
    { key: 'in', label: 'Check In', render: (r) => <span className="text-xs text-zinc-300">{new Date(r.check_in_time).toLocaleTimeString()}</span> },
    { key: 'out', label: 'Check Out', render: (r) => <span className="text-xs text-zinc-400">{r.check_out_time ? new Date(r.check_out_time).toLocaleTimeString() : 'Active'}</span> },
    { key: 'dur', label: 'Duration', render: (r) => <span className="text-xs text-emerald-300">{r.duration_minutes != null ? `${r.duration_minutes} min` : 'In progress'}</span> },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">My Attendance</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Mark your gym check-in and check-out. Duplicate active sessions are prevented.
          </p>
        </div>
        {active ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleCheckOut}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
            Check Out
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleCheckIn}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            Check In Now
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard icon={CalendarCheck2} label="Visits This Month" value={data?.this_month_visits ?? '—'} />
        <StatCard icon={CheckCircle2} label="Total Visits" value={data?.total_visits ?? '—'} accent="sky" />
      </div>

      <DataTable
        columns={columns}
        rows={data?.history || []}
        loading={loading}
        emptyTitle="No visits logged yet"
        emptyDescription="Click Check In Now to record your first workout visit."
      />
    </div>
  )
}
