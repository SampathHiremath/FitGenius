import { useEffect, useState } from 'react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function TrainerAttendancePage() {
  const { error: showError } = useNotification()
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiClient
      .get('/attendance/')
      .then((res) => setRecords(res.data.results || res.data))
      .catch((err) => showError(extractApiError(err, 'Failed to load attendance records.')))
      .finally(() => setLoading(false))
  }, [showError])

  const columns = [
    {
      key: 'member',
      label: 'Member',
      render: (r) => (
        <div>
          <p className="font-semibold text-white">{r.member_name}</p>
          <p className="text-xs text-zinc-500">{r.member_code}</p>
        </div>
      ),
    },
    { key: 'date', label: 'Date', render: (r) => <span className="text-xs text-zinc-300">{r.date}</span> },
    {
      key: 'check_in',
      label: 'Check In',
      render: (r) => <span className="text-xs text-zinc-300">{new Date(r.check_in_time).toLocaleTimeString()}</span>,
    },
    {
      key: 'check_out',
      label: 'Check Out',
      render: (r) => <span className="text-xs text-zinc-400">{r.check_out_time ? new Date(r.check_out_time).toLocaleTimeString() : 'Active'}</span>,
    },
    {
      key: 'duration',
      label: 'Duration',
      render: (r) => <span className="text-xs text-emerald-300">{r.duration_minutes != null ? `${r.duration_minutes} min` : '—'}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Assigned Member Attendance</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Attendance logs scoped strictly to members assigned to you.
        </p>
      </div>
      <DataTable
        columns={columns}
        rows={records}
        loading={loading}
        emptyTitle="No attendance records yet"
        emptyDescription="When your assigned members check in, their sessions appear here."
      />
    </div>
  )
}
