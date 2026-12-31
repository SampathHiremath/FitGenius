import { useCallback, useEffect, useState } from 'react'
import { Loader2, MessageSquareText, Search } from 'lucide-react'
import apiClient from '../../api/client'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

export default function AssignedMembersPage() {
  const { success, error: showError } = useNotification()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchAssigned = useCallback(async () => {
    setLoading(true)
    try {
      const params = search.trim() ? { search: search.trim() } : {}
      const res = await apiClient.get('/members/', { params })
      setMembers(res.data.results || res.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load assigned members.'))
    } finally {
      setLoading(false)
    }
  }, [search, showError])

  useEffect(() => {
    const timer = setTimeout(fetchAssigned, 200)
    return () => clearTimeout(timer)
  }, [fetchAssigned])

  const handleSaveNotes = async (e) => {
    e.preventDefault()
    if (!selected) return
    setSaving(true)
    try {
      await apiClient.patch(`/members/${selected.id}/`, { trainer_notes: notes })
      success(`Feedback saved for ${selected.user.full_name}.`)
      setSelected(null)
      fetchAssigned()
    } catch (err) {
      showError(extractApiError(err, 'Could not save feedback notes.'))
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'member', label: 'Member', render: (m) => <div><p className="font-semibold text-slate-900">{m.user.full_name}</p><p className="text-xs text-slate-500">{m.member_code} &middot; {m.user.email}</p></div> },
    { key: 'goal', label: 'Goal & Level', render: (m) => <div><p className="text-xs font-medium capitalize text-slate-800">{m.fitness_goal.replace(/_/g, ' ')}</p><p className="text-xs capitalize text-slate-500">{m.experience_level}</p></div> },
    { key: 'metrics', label: 'Biometrics', render: (m) => <span className="text-xs text-slate-600">{m.current_weight_kg ? `${m.current_weight_kg} kg` : '—'}{m.target_weight_kg ? ` → ${m.target_weight_kg} kg` : ''}{m.bmi ? ` · BMI ${m.bmi}` : ''}</span> },
    { key: 'notes', label: 'Coach Feedback', render: (m) => <p className="max-w-xs truncate text-xs text-slate-500">{m.trainer_notes || 'No notes yet'}</p> },
    {
      key: 'actions', label: 'Actions', headerClassName: 'text-right', className: 'text-right',
      render: (m) => (
        <button type="button" onClick={() => { setSelected(m); setNotes(m.trainer_notes || '') }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
          <MessageSquareText className="h-3.5 w-3.5" /> Profile &amp; Feedback
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Assigned Members</h1>
        <p className="mt-1 text-sm text-slate-500">Only members assigned to you appear here.</p>
      </div>
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your assigned members..." className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500" />
      </div>
      <DataTable columns={columns} rows={members} loading={loading} emptyTitle="No assigned members yet" emptyDescription="An Admin will assign members to you." />
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.user.full_name || 'Member Details'} subtitle={selected ? `${selected.member_code} · ${selected.user.email}` : ''}>
        {selected && (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-3">
              <div><p className="text-slate-500">Goal</p><p className="mt-0.5 font-semibold capitalize text-slate-900">{selected.fitness_goal.replace(/_/g, ' ')}</p></div>
              <div><p className="text-slate-500">Height / Weight</p><p className="mt-0.5 font-semibold text-slate-900">{selected.height_cm ? `${selected.height_cm} cm` : '—'} / {selected.current_weight_kg ? `${selected.current_weight_kg} kg` : '—'}</p></div>
              <div><p className="text-slate-500">BMI</p><p className="mt-0.5 font-semibold text-slate-900">{selected.bmi ?? '—'}</p></div>
            </div>
            {selected.medical_notes && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-semibold">Medical Notes / Limitations</p>
                <p className="mt-1">{selected.medical_notes}</p>
              </div>
            )}
            <form onSubmit={handleSaveNotes} className="space-y-3">
              <label className="block text-xs font-medium text-slate-700">Trainer Feedback &amp; Notes</label>
              <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSelected(null)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700">Close</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save Feedback</button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  )
}
