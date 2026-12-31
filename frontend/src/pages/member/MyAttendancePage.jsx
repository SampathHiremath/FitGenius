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

  useEffect(() => { loadData() }, [loadData])

  const act = async (endpoint, msg) => {
    setBusy(true)
    try {
      await apiClient.post(endpoint, {})
      success(msg)
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Action failed.'))
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'date', label: 'Date', render: (r) => <span className="text-xs font-medium text-slate-900">{r.date}</span> },
    { key: 'in', label: 'Check In', render: (r) => <span className="text-xs text-slate-700">{new Date(r.check_in_time).toLocaleTimeString()}</span> },
    { key: 'out', label: 'Check Out', render: (r) => <span className="text-xs text-slate-500">{r.check_out_time ? new Date(r.check_out_time).toLocaleTimeString() : 'Active'}</span> },
    { key: 'dur', label: 'Duration', render: (r) => <span className="text-xs text-slate-700">{r.duration_minutes != null ? `${r.duration_minutes} min` : 'In progress'}</span> },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-slate-900">My Attendance</h1><p className="mt-1 text-sm text-slate-500">Check in and check out of your sessions.</p></div>
        {data?.active_session ? (
          <button type="button" disabled={busy} onClick={() => act('/attendance/check-out/', 'Checked out.')} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />} Check Out
          </button>
        ) : (
          <button type="button" disabled={busy} onClick={() => act('/attendance/check-in/', 'Checked in!')} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />} Check In Now
          </button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard icon={CalendarCheck2} label="Visits This Month" value={data?.this_month_visits ?? '—'} />
        <StatCard icon={CheckCircle2} label="Total Visits" value={data?.total_visits ?? '—'} />
      </div>
      <DataTable columns={columns} rows={data?.history || []} loading={loading} emptyTitle="No visits yet" emptyDescription="Click Check In Now to record your visit." />
    </div>
  )
}
