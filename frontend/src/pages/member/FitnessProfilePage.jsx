import { useEffect, useState } from 'react'
import { Loader2, MessageSquareText, Save } from 'lucide-react'
import apiClient from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const GOALS = [
  { value: 'general_fitness', label: 'General Fitness' }, { value: 'weight_loss', label: 'Weight Loss' },
  { value: 'muscle_gain', label: 'Muscle Gain' }, { value: 'strength', label: 'Strength' },
  { value: 'endurance', label: 'Endurance' }, { value: 'flexibility', label: 'Flexibility' },
]
const inputCls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500'

export default function FitnessProfilePage() {
  const { success, error: showError } = useNotification()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState({ fitness_goal: 'general_fitness', experience_level: 'beginner', height_cm: '', current_weight_kg: '', target_weight_kg: '', medical_notes: '', emergency_contact_name: '', emergency_contact_phone: '' })

  useEffect(() => {
    apiClient.get('/members/me/').then((res) => {
      const d = res.data
      setProfile(d)
      setForm({ fitness_goal: d.fitness_goal || 'general_fitness', experience_level: d.experience_level || 'beginner', height_cm: d.height_cm ?? '', current_weight_kg: d.current_weight_kg ?? '', target_weight_kg: d.target_weight_kg ?? '', medical_notes: d.medical_notes || '', emergency_contact_name: d.emergency_contact_name || '', emergency_contact_phone: d.emergency_contact_phone || '' })
    }).catch((err) => showError(extractApiError(err, 'Failed to load profile.'))).finally(() => setLoading(false))
  }, [showError])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await apiClient.patch('/members/me/', { ...form, height_cm: form.height_cm === '' ? null : form.height_cm, current_weight_kg: form.current_weight_kg === '' ? null : form.current_weight_kg, target_weight_kg: form.target_weight_kg === '' ? null : form.target_weight_kg })
      setProfile(res.data)
      success('Fitness profile updated.')
    } catch (err) {
      showError(extractApiError(err, 'Could not update profile.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner label="Loading your fitness profile..." />

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Fitness Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Member Code: <span className="font-semibold text-slate-900">{profile?.member_code}</span>{profile?.bmi ? ` · BMI: ${profile.bmi}` : ''}</p>
      </div>
      {profile?.trainer_notes && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-800"><MessageSquareText className="h-4 w-4" /> Feedback from {profile.assigned_trainer_detail?.full_name || 'Your Trainer'}</p>
          <p className="mt-1.5 text-sm text-blue-900">{profile.trainer_notes}</p>
        </div>
      )}
      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Fitness Goal</label><select value={form.fitness_goal} onChange={(e) => setForm((p) => ({ ...p, fitness_goal: e.target.value }))} className={inputCls}>{GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}</select></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Experience Level</label><select value={form.experience_level} onChange={(e) => setForm((p) => ({ ...p, experience_level: e.target.value }))} className={inputCls}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Height (cm)</label><input type="number" step="0.1" value={form.height_cm} onChange={(e) => setForm((p) => ({ ...p, height_cm: e.target.value }))} className={inputCls} /></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Current Weight (kg)</label><input type="number" step="0.1" value={form.current_weight_kg} onChange={(e) => setForm((p) => ({ ...p, current_weight_kg: e.target.value }))} className={inputCls} /></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Target Weight (kg)</label><input type="number" step="0.1" value={form.target_weight_kg} onChange={(e) => setForm((p) => ({ ...p, target_weight_kg: e.target.value }))} className={inputCls} /></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Emergency Contact Name</label><input value={form.emergency_contact_name} onChange={(e) => setForm((p) => ({ ...p, emergency_contact_name: e.target.value }))} className={inputCls} /></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-700">Emergency Contact Phone</label><input value={form.emergency_contact_phone} onChange={(e) => setForm((p) => ({ ...p, emergency_contact_phone: e.target.value }))} className={inputCls} /></div>
          <div className="sm:col-span-2"><label className="mb-1 block text-xs font-medium text-slate-700">Medical Notes / Limitations</label><textarea rows={3} value={form.medical_notes} onChange={(e) => setForm((p) => ({ ...p, medical_notes: e.target.value }))} className={inputCls} /></div>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save Profile</button>
        </div>
      </form>
    </div>
  )
}
