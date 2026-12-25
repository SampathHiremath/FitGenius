import { useEffect, useState } from 'react'
import { Camera, Loader2, Save, Trash2 } from 'lucide-react'
import apiClient from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import { extractApiError } from '../utils/errorMessage'

export default function ProfilePage() {
  const { user, updateProfile, deleteProfilePhoto } = useAuth()
  const { success, error: showError } = useNotification()

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    bio: '',
  })
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  const [passwords, setPasswords] = useState({
    old_password: '',
    new_password: '',
    new_password_confirm: '',
  })
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    if (user) {
      setForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone: user.phone || '',
        date_of_birth: user.date_of_birth || '',
        gender: user.gender || '',
        bio: user.bio || '',
      })
    }
  }, [user])

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        date_of_birth: form.date_of_birth || null,
      }
      await updateProfile(payload)
      success('Profile saved successfully.')
    } catch (err) {
      showError(extractApiError(err, 'Could not update profile.'))
    } finally {
      setSaving(false)
    }
  }

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingPhoto(true)
    try {
      const formData = new FormData()
      formData.append('profile_photo', file)
      await updateProfile(formData)
      success('Profile photo updated.')
    } catch (err) {
      showError(extractApiError(err, 'Could not upload photo.'))
    } finally {
      setUploadingPhoto(false)
      e.target.value = ''
    }
  }

  const handleDeletePhoto = async () => {
    setUploadingPhoto(true)
    try {
      await deleteProfilePhoto()
      success('Profile photo removed.')
    } catch (err) {
      showError(extractApiError(err, 'Could not remove photo.'))
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (passwords.new_password !== passwords.new_password_confirm) {
      showError('New passwords do not match.')
      return
    }
    setChangingPassword(true)
    try {
      const res = await apiClient.post('/auth/change-password/', passwords)
      success(res.data.message)
      setPasswords({ old_password: '', new_password: '', new_password_confirm: '' })
    } catch (err) {
      showError(extractApiError(err, 'Could not change password.'))
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">My Profile</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Manage your personal details, profile photo, and account password.
        </p>
      </div>

      {/* Photo Card */}
      <section className="flex flex-wrap items-center gap-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6">
        {user?.profile_photo_url ? (
          <img
            src={user.profile_photo_url}
            alt={user.full_name}
            className="h-20 w-20 rounded-full object-cover ring-2 ring-emerald-500/40"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 text-2xl font-bold text-emerald-300 ring-2 ring-emerald-500/30">
            {(user?.first_name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
          </div>
        )}
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-white">{user?.full_name}</h2>
          <p className="text-sm text-zinc-400">{user?.email}</p>
          <p className="mt-1 text-xs capitalize text-emerald-400">
            Role: {user?.role}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400">
            {uploadingPhoto ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
            Upload Photo
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              onChange={handlePhotoChange}
              disabled={uploadingPhoto}
              className="hidden"
            />
          </label>
          {user?.profile_photo_url && (
            <button
              type="button"
              onClick={handleDeletePhoto}
              disabled={uploadingPhoto}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>
      </section>

      {/* Profile Details Form */}
      <form
        onSubmit={handleProfileSave}
        className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6"
      >
        <h2 className="mb-5 text-base font-semibold text-white">Personal Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="first_name" className="mb-1.5 block text-xs font-medium text-zinc-300">
              First Name
            </label>
            <input
              id="first_name"
              required
              value={form.first_name}
              onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="last_name" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Last Name
            </label>
            <input
              id="last_name"
              required
              value={form.last_name}
              onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="phone" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Phone
            </label>
            <input
              id="phone"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="date_of_birth" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Date of Birth
            </label>
            <input
              id="date_of_birth"
              type="date"
              value={form.date_of_birth}
              onChange={(e) => setForm((p) => ({ ...p, date_of_birth: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="gender" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Gender
            </label>
            <select
              id="gender"
              value={form.gender}
              onChange={(e) => setForm((p) => ({ ...p, gender: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            >
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
              <option value="prefer_not_to_say">Prefer not to say</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bio" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Bio
            </label>
            <textarea
              id="bio"
              rows={3}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile
          </button>
        </div>
      </form>

      {/* Change Password Form */}
      <form
        onSubmit={handlePasswordChange}
        className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6"
      >
        <h2 className="mb-5 text-base font-semibold text-white">Change Password</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="old_password" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Current Password
            </label>
            <input
              id="old_password"
              type="password"
              required
              value={passwords.old_password}
              onChange={(e) => setPasswords((p) => ({ ...p, old_password: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="new_password" className="mb-1.5 block text-xs font-medium text-zinc-300">
              New Password
            </label>
            <input
              id="new_password"
              type="password"
              required
              minLength={8}
              value={passwords.new_password}
              onChange={(e) => setPasswords((p) => ({ ...p, new_password: e.target.value }))}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
          <div>
            <label htmlFor="new_password_confirm" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Confirm New Password
            </label>
            <input
              id="new_password_confirm"
              type="password"
              required
              minLength={8}
              value={passwords.new_password_confirm}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, new_password_confirm: e.target.value }))
              }
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button
            type="submit"
            disabled={changingPassword}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-60"
          >
            {changingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>
        </div>
      </form>
    </div>
  )
}
