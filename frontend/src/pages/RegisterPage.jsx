import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import { extractApiError } from '../utils/errorMessage'

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'

export default function RegisterPage() {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    password_confirm: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const { register } = useAuth()
  const { success } = useNotification()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.password_confirm) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await register(form)
      success('Account created successfully! Please sign in.')
      navigate('/login', { replace: true, state: { registeredEmail: form.email } })
    } catch (err) {
      setError(extractApiError(err, 'Could not create your account.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-lg items-center px-6 py-12">
      <div className="w-full rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold text-slate-900">Create your member account</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            New registrations receive Gym Member access. Trainers are created by Admins.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="first_name" className="mb-1 block text-xs font-medium text-slate-700">First Name</label>
              <input id="first_name" name="first_name" required value={form.first_name} onChange={handleChange} className={inputCls} />
            </div>
            <div>
              <label htmlFor="last_name" className="mb-1 block text-xs font-medium text-slate-700">Last Name</label>
              <input id="last_name" name="last_name" required value={form.last_name} onChange={handleChange} className={inputCls} />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-medium text-slate-700">Email Address</label>
            <input id="email" name="email" type="email" required autoComplete="email" value={form.email} onChange={handleChange} className={inputCls} />
          </div>

          <div>
            <label htmlFor="phone" className="mb-1 block text-xs font-medium text-slate-700">Phone (Optional)</label>
            <input id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange} className={inputCls} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="password" className="mb-1 block text-xs font-medium text-slate-700">Password</label>
              <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={handleChange} className={inputCls} />
            </div>
            <div>
              <label htmlFor="password_confirm" className="mb-1 block text-xs font-medium text-slate-700">Confirm Password</label>
              <input id="password_confirm" name="password_confirm" type="password" required minLength={8} autoComplete="new-password" value={form.password_confirm} onChange={handleChange} className={inputCls} />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
