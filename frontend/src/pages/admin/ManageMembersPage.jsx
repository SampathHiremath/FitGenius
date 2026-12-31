import { useCallback, useEffect, useState } from 'react'
import { Loader2, Pencil, Plus, Search, Trash2, UserPlus } from 'lucide-react'
import apiClient from '../../api/client'
import ConfirmDialog from '../../components/ConfirmDialog'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const GOALS = [
  { value: 'general_fitness', label: 'General Fitness' },
  { value: 'weight_loss', label: 'Weight Loss' },
  { value: 'muscle_gain', label: 'Muscle Gain' },
  { value: 'strength', label: 'Strength' },
  { value: 'endurance', label: 'Endurance' },
  { value: 'flexibility', label: 'Flexibility' },
]

const LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
]

const EMPTY_FORM = {
  first_name: '', last_name: '', email: '', phone: '', password: '',
  fitness_goal: 'general_fitness', experience_level: 'beginner',
  height_cm: '', current_weight_kg: '', target_weight_kg: '',
  assigned_trainer_id: '', medical_notes: '', emergency_contact_name: '', emergency_contact_phone: '',
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'

export default function ManageMembersPage() {
  const { success, error: showError } = useNotification()
  const [members, setMembers] = useState([])
  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [goalFilter, setGoalFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingMember, setEditingMember] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  const [assignMember, setAssignMember] = useState(null)
  const [selectedTrainerId, setSelectedTrainerId] = useState('')
  const [assigning, setAssigning] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (search.trim()) params.search = search.trim()
      if (goalFilter) params.fitness_goal = goalFilter
      const res = await apiClient.get('/members/', { params })
      setMembers(res.data.results || res.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load members.'))
    } finally {
      setLoading(false)
    }
  }, [search, goalFilter, showError])

  useEffect(() => {
    const timer = setTimeout(fetchMembers, 200)
    return () => clearTimeout(timer)
  }, [fetchMembers])

  useEffect(() => {
    apiClient.get('/trainers/').then((res) => setTrainers(res.data.results || res.data)).catch(() => {})
  }, [])

  const openCreateModal = () => { setEditingMember(null); setForm(EMPTY_FORM); setFormOpen(true) }
  const openEditModal = (m) => {
    setEditingMember(m)
    setForm({
      first_name: m.user.first_name || '', last_name: m.user.last_name || '',
      email: m.user.email || '', phone: m.user.phone || '', password: '',
      fitness_goal: m.fitness_goal || 'general_fitness', experience_level: m.experience_level || 'beginner',
      height_cm: m.height_cm ?? '', current_weight_kg: m.current_weight_kg ?? '', target_weight_kg: m.target_weight_kg ?? '',
      assigned_trainer_id: m.assigned_trainer ?? '', medical_notes: m.medical_notes || '',
      emergency_contact_name: m.emergency_contact_name || '', emergency_contact_phone: m.emergency_contact_phone || '',
    })
    setFormOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        first_name: form.first_name, last_name: form.last_name, phone: form.phone,
        fitness_goal: form.fitness_goal, experience_level: form.experience_level,
        height_cm: form.height_cm === '' ? null : form.height_cm,
        current_weight_kg: form.current_weight_kg === '' ? null : form.current_weight_kg,
        target_weight_kg: form.target_weight_kg === '' ? null : form.target_weight_kg,
        assigned_trainer_id: form.assigned_trainer_id === '' ? null : Number(form.assigned_trainer_id),
        medical_notes: form.medical_notes,
        emergency_contact_name: form.emergency_contact_name, emergency_contact_phone: form.emergency_contact_phone,
      }
      if (editingMember) {
        await apiClient.patch(`/members/${editingMember.id}/`, payload)
        success('Member updated successfully.')
      } else {
        await apiClient.post('/members/', { ...payload, email: form.email, password: form.password })
        success('Member created successfully.')
      }
      setFormOpen(false)
      fetchMembers()
    } catch (err) {
      showError(extractApiError(err, 'Could not save member.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleAssignSubmit = async (e) => {
    e.preventDefault()
    if (!assignMember) return
    setAssigning(true)
    try {
      const res = await apiClient.post(`/members/${assignMember.id}/assign-trainer/`, {
        trainer_id: selectedTrainerId === '' ? null : Number(selectedTrainerId),
      })
      success(res.data.message)
      setAssignMember(null)
      fetchMembers()
    } catch (err) {
      showError(extractApiError(err, 'Could not assign trainer.'))
    } finally {
      setAssigning(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await apiClient.delete(`/members/${deleteTarget.id}/`)
      success(`Deleted member ${deleteTarget.user.full_name}.`)
      setDeleteTarget(null)
      fetchMembers()
    } catch (err) {
      showError(extractApiError(err, 'Could not delete member.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'member', label: 'Member',
      render: (m) => (
        <div>
          <p className="font-semibold text-slate-900">{m.user.full_name}</p>
          <p className="text-xs text-slate-500">{m.member_code} &middot; {m.user.email}</p>
        </div>
      ),
    },
    {
      key: 'goal', label: 'Goal / Level',
      render: (m) => (
        <div>
          <p className="text-xs font-medium capitalize text-slate-800">{m.fitness_goal.replace(/_/g, ' ')}</p>
          <p className="text-xs capitalize text-slate-500">{m.experience_level}</p>
        </div>
      ),
    },
    {
      key: 'trainer', label: 'Assigned Trainer',
      render: (m) =>
        m.assigned_trainer_detail ? (
          <div>
            <p className="text-xs font-medium text-slate-900">{m.assigned_trainer_detail.full_name}</p>
            <p className="text-xs text-slate-500">{m.assigned_trainer_detail.specialization}</p>
          </div>
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">Unassigned</span>
        ),
    },
    {
      key: 'metrics', label: 'Weight / BMI',
      render: (m) => <span className="text-xs text-slate-600">{m.current_weight_kg ? `${m.current_weight_kg} kg` : '—'}{m.bmi ? ` · BMI ${m.bmi}` : ''}</span>,
    },
    {
      key: 'actions', label: 'Actions', headerClassName: 'text-right', className: 'text-right',
      render: (m) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => { setAssignMember(m); setSelectedTrainerId(m.assigned_trainer ?? '') }} className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600" title="Assign Trainer"><UserPlus className="h-4 w-4" /></button>
          <button type="button" onClick={() => openEditModal(m)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Edit Member"><Pencil className="h-4 w-4" /></button>
          <button type="button" onClick={() => setDeleteTarget(m)} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete Member"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Members</h1>
          <p className="mt-1 text-sm text-slate-500">Create, edit, delete, and assign trainers to gym members.</p>
        </div>
        <button type="button" onClick={openCreateModal} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Add Member
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, email, or code..." className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500" />
        </div>
        <select value={goalFilter} onChange={(e) => setGoalFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500">
          <option value="">All Goals</option>
          {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
      </div>

      <DataTable columns={columns} rows={members} loading={loading} emptyTitle="No members found" emptyDescription="Click Add Member to register your first member." />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingMember ? 'Edit Member' : 'Add New Member'} subtitle={editingMember ? editingMember.member_code : 'Creates a member login and profile.'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-medium text-slate-700">First Name</label><input required value={form.first_name} onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Last Name</label><input required value={form.last_name} onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))} className={inputCls} /></div>
            {!editingMember && (
              <>
                <div><label className="mb-1 block text-xs font-medium text-slate-700">Email</label><input required type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className={inputCls} /></div>
                <div><label className="mb-1 block text-xs font-medium text-slate-700">Password</label><input required type="password" minLength={8} value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className={inputCls} /></div>
              </>
            )}
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Phone</label><input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className={inputCls} /></div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Assigned Trainer</label>
              <select value={form.assigned_trainer_id} onChange={(e) => setForm((p) => ({ ...p, assigned_trainer_id: e.target.value }))} className={inputCls}>
                <option value="">Unassigned</option>
                {trainers.map((t) => <option key={t.id} value={t.id}>{t.user.full_name} ({t.specialization})</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Fitness Goal</label>
              <select value={form.fitness_goal} onChange={(e) => setForm((p) => ({ ...p, fitness_goal: e.target.value }))} className={inputCls}>
                {GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Experience Level</label>
              <select value={form.experience_level} onChange={(e) => setForm((p) => ({ ...p, experience_level: e.target.value }))} className={inputCls}>
                {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Height (cm)</label><input type="number" step="0.1" value={form.height_cm} onChange={(e) => setForm((p) => ({ ...p, height_cm: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Current Weight (kg)</label><input type="number" step="0.1" value={form.current_weight_kg} onChange={(e) => setForm((p) => ({ ...p, current_weight_kg: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Target Weight (kg)</label><input type="number" step="0.1" value={form.target_weight_kg} onChange={(e) => setForm((p) => ({ ...p, target_weight_kg: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Emergency Contact</label><input value={form.emergency_contact_name} onChange={(e) => setForm((p) => ({ ...p, emergency_contact_name: e.target.value }))} className={inputCls} /></div>
          </div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Medical Notes / Limitations</label><textarea rows={2} value={form.medical_notes} onChange={(e) => setForm((p) => ({ ...p, medical_notes: e.target.value }))} className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700">Cancel</button>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {editingMember ? 'Save Changes' : 'Create Member'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(assignMember)} onClose={() => setAssignMember(null)} title="Assign Trainer" subtitle={assignMember ? `Member: ${assignMember.user.full_name}` : ''} size="sm">
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <select value={selectedTrainerId} onChange={(e) => setSelectedTrainerId(e.target.value)} className={inputCls}>
            <option value="">Unassigned (No trainer)</option>
            {trainers.map((t) => <option key={t.id} value={t.id}>{t.user.full_name} — {t.specialization}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssignMember(null)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700">Cancel</button>
            <button type="submit" disabled={assigning} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
              {assigning && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} loading={deleting} title="Delete Member" message={deleteTarget ? `Permanently delete ${deleteTarget.user.full_name} (${deleteTarget.user.email})?` : ''} />
    </div>
  )
}
