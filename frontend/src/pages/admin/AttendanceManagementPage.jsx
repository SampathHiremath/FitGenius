import { useCallback, useEffect, useState } from 'react'
import { CalendarCheck2, Clock, LogIn, LogOut, Users } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import StatCard from '../../components/StatCard'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function AttendanceManagementPage() {
  const { success, error: showError } = useNotification()
  const [records, setRecords] = useState([])
  const [members, setMembers] = useState([])
  const [report, setReport] = useState(null)
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [attRes, memRes, repRes] = await Promise.all([
        apiClient.get('/attendance/'),
        apiClient.get('/members/'),
        apiClient.get('/attendance/reports/'),
      ])
      setRecords(attRes.data.results || attRes.data)
      setMembers(memRes.data.results || memRes.data)
      setReport(repRes.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load attendance data.'))
    } finally {
      setLoading(false)
    }
  }, [showError])

  useEffect(() => { loadData() }, [loadData])

  const handleCheckIn = async () => {
    if (!selectedMemberId) return showError('Select a member first.')
    setBusy(true)
    try {
      await apiClient.post('/attendance/check-in/', { member_id: Number(selectedMemberId) })
      success('Member checked in.')
      setSelectedMemberId('')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Check-in failed.'))
    } finally {
      setBusy(false)
    }
  }

  const handleCheckOut = async (attendanceId) => {
    setBusy(true)
    try {
      await apiClient.post('/attendance/check-out/', { attendance_id: attendanceId })
      success('Member checked out.')
      loadData()
    } catch (err) {
      showError(extractApiError(err, 'Check-out failed.'))
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'member', label: 'Member', render: (r) => <div><p className="font-semibold text-slate-900">{r.member_name}</p><p className="text-xs text-slate-500">{r.member_code}</p></div> },
    { key: 'date', label: 'Date', render: (r) => <span className="text-xs text-slate-700">{r.date}</span> },
    { key: 'check_in', label: 'Check In', render: (r) => <span className="text-xs text-slate-700">{new Date(r.check_in_time).toLocaleTimeString()}</span> },
    { key: 'check_out', label: 'Check Out', render: (r) => <span className="text-xs text-slate-500">{r.check_out_time ? new Date(r.check_out_time).toLocaleTimeString() : 'Active session'}</span> },
    { key: 'duration', label: 'Duration', render: (r) => <span className="text-xs text-slate-700">{r.duration_minutes != null ? `${r.duration_minutes} min` : '—'}</span> },
    {
      key: 'action', label: 'Action', headerClassName: 'text-right', className: 'text-right',
      render: (r) => r.is_active_session ? (
        <button type="button" disabled={busy} onClick={() => handleCheckOut(r.id)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <LogOut className="h-3.5 w-3.5" /> Check Out
        </button>
      ) : <span className="text-xs text-slate-400">Completed</span>,
    },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Attendance</h1>
        <p className="mt-1 text-sm text-slate-500">Track daily check-ins, check-outs, and active sessions.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={CalendarCheck2} label="Today Check-Ins" value={report?.today_check_ins ?? '—'} />
        <StatCard icon={Users} label="Currently In Gym" value={report?.currently_checked_in ?? '—'} />
        <StatCard icon={Clock} label="Visits This Month" value={report?.this_month_visits ?? '—'} />
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <select value={selectedMemberId} onChange={(e) => setSelectedMemberId(e.target.value)} className="min-w-[240px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500">
          <option value="">Select a member to check in...</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.user.full_name} ({m.member_code})</option>)}
        </select>
        <button type="button" onClick={handleCheckIn} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
          <LogIn className="h-4 w-4" /> Check In Member
        </button>
      </div>
      <DataTable columns={columns} rows={records} loading={loading} emptyTitle="No attendance records" emptyDescription="Check in a member above." />
    </div>
  )
}
