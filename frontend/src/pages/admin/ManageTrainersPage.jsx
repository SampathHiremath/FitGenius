import { useCallback, useEffect, useState } from 'react'
import { Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import apiClient from '../../api/client'
import ConfirmDialog from '../../components/ConfirmDialog'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const EMPTY_FORM = {
  first_name: '', last_name: '', email: '', phone: '', password: '',
  specialization: 'Strength & Conditioning', certification: '', experience_years: 0,
  hourly_rate: '', is_available: true, bio: '',
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'

export default function ManageTrainersPage() {
  const { success, error: showError } = useNotification()
  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingTrainer, setEditingTrainer] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchTrainers = useCallback(async () => {
    setLoading(true)
    try {
      const params = {}
      if (search.trim()) params.search = search.trim()
      if (availabilityFilter !== '') params.is_available = availabilityFilter
      const res = await apiClient.get('/trainers/', { params })
      setTrainers(res.data.results || res.data)
    } catch (err) {
      showError(extractApiError(err, 'Failed to load trainers.'))
    } finally {
      setLoading(false)
    }
  }, [search, availabilityFilter, showError])

  useEffect(() => {
    const timer = setTimeout(fetchTrainers, 200)
    return () => clearTimeout(timer)
  }, [fetchTrainers])

  const openCreateModal = () => { setEditingTrainer(null); setForm(EMPTY_FORM); setFormOpen(true) }
  const openEditModal = (t) => {
    setEditingTrainer(t)
    setForm({
      first_name: t.user.first_name || '', last_name: t.user.last_name || '',
      email: t.user.email || '', phone: t.user.phone || '', password: '',
      specialization: t.specialization || '', certification: t.certification || '',
      experience_years: t.experience_years ?? 0, hourly_rate: t.hourly_rate ?? '',
      is_available: Boolean(t.is_available), bio: t.user.bio || '',
    })
    setFormOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        first_name: form.first_name, last_name: form.last_name, phone: form.phone, bio: form.bio,
        specialization: form.specialization, certification: form.certification,
        experience_years: Number(form.experience_years) || 0,
        hourly_rate: form.hourly_rate === '' ? null : form.hourly_rate,
        is_available: form.is_available,
      }
      if (editingTrainer) {
        await apiClient.patch(`/trainers/${editingTrainer.id}/`, payload)
        success('Trainer updated successfully.')
      } else {
        await apiClient.post('/trainers/', { ...payload, email: form.email, password: form.password })
        success('Trainer created successfully.')
      }
      setFormOpen(false)
      fetchTrainers()
    } catch (err) {
      showError(extractApiError(err, 'Could not save trainer.'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await apiClient.delete(`/trainers/${deleteTarget.id}/`)
      success(`Deleted trainer ${deleteTarget.user.full_name}.`)
      setDeleteTarget(null)
      fetchTrainers()
    } catch (err) {
      showError(extractApiError(err, 'Could not delete trainer.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'trainer', label: 'Trainer',
      render: (t) => (
        <div>
          <p className="font-semibold text-slate-900">{t.user.full_name}</p>
          <p className="text-xs text-slate-500">{t.user.email}</p>
        </div>
      ),
    },
    {
      key: 'specialization', label: 'Specialization',
      render: (t) => (
        <div>
          <p className="text-xs font-medium text-slate-800">{t.specialization}</p>
          <p className="text-xs text-slate-500">{t.certification || 'No cert listed'}</p>
        </div>
      ),
    },
    { key: 'experience', label: 'Experience', render: (t) => <span className="text-xs text-slate-600">{t.experience_years} yrs</span> },
    {
      key: 'members', label: 'Assigned Members',
      render: (t) => <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">{t.assigned_members_count ?? 0}</span>,
    },
    {
      key: 'status', label: 'Availability',
      render: (t) => (
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${t.is_available ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
          {t.is_available ? 'Available' : 'Unavailable'}
        </span>
      ),
    },
    {
      key: 'actions', label: 'Actions', headerClassName: 'text-right', className: 'text-right',
      render: (t) => (
        <div className="inline-flex items-center gap-1">
          <button type="button" onClick={() => openEditModal(t)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Edit Trainer"><Pencil className="h-4 w-4" /></button>
          <button type="button" onClick={() => setDeleteTarget(t)} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete Trainer"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Trainers</h1>
          <p className="mt-1 text-sm text-slate-500">Add coaches, update availability, and monitor client load.</p>
        </div>
        <button type="button" onClick={openCreateModal} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" /> Add Trainer
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search trainers..." className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500" />
        </div>
        <select value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500">
          <option value="">All Status</option>
          <option value="true">Available</option>
          <option value="false">Unavailable</option>
        </select>
      </div>

      <DataTable columns={columns} rows={trainers} loading={loading} emptyTitle="No trainers found" emptyDescription="Click Add Trainer to onboard a coach." />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingTrainer ? 'Edit Trainer' : 'Add New Trainer'} subtitle="Creates a trainer login and profile.">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1 block text-xs font-medium text-slate-700">First Name</label><input required value={form.first_name} onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Last Name</label><input required value={form.last_name} onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))} className={inputCls} /></div>
            {!editingTrainer && (
              <>
                <div><label className="mb-1 block text-xs font-medium text-slate-700">Email</label><input required type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className={inputCls} /></div>
                <div><label className="mb-1 block text-xs font-medium text-slate-700">Password</label><input required type="password" minLength={8} value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className={inputCls} /></div>
              </>
            )}
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Phone</label><input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Specialization</label><input required value={form.specialization} onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Certification</label><input value={form.certification} onChange={(e) => setForm((p) => ({ ...p, certification: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Experience (Years)</label><input type="number" min={0} max={60} value={form.experience_years} onChange={(e) => setForm((p) => ({ ...p, experience_years: e.target.value }))} className={inputCls} /></div>
            <div><label className="mb-1 block text-xs font-medium text-slate-700">Hourly Rate</label><input type="number" min={0} step="0.01" value={form.hourly_rate} onChange={(e) => setForm((p) => ({ ...p, hourly_rate: e.target.value }))} className={inputCls} /></div>
            <label className="flex items-center gap-2 pt-5 text-sm text-slate-700">
              <input type="checkbox" checked={form.is_available} onChange={(e) => setForm((p) => ({ ...p, is_available: e.target.checked }))} className="h-4 w-4 accent-blue-600" />
              Available for assignments
            </label>
          </div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Coach Bio</label><textarea rows={2} value={form.bio} onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))} className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700">Cancel</button>
            <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {editingTrainer ? 'Save Changes' : 'Create Trainer'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} loading={deleting} title="Delete Trainer" message={deleteTarget ? `Delete ${deleteTarget.user.full_name}? Assigned members will become unassigned.` : ''} />
    </div>
  )
}
