import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Bot,
  CheckCircle2,
  Database,
  Dumbbell,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react'
import apiClient from '../api/client'

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Role-Based Access',
    description: 'Separate dashboards and permissions for Admins, Trainers, and Members.',
  },
  {
    icon: Users,
    title: 'Gym Operations',
    description: 'Manage members, trainers, plans, renewals, attendance, and payment records.',
  },
  {
    icon: Dumbbell,
    title: 'Workouts & Progress',
    description: 'Assign plans, track weekly schedules, and monitor weight trends over time.',
  },
  {
    icon: Bot,
    title: 'AI Fitness Assistant',
    description: 'Chat with a fitness coach and generate workout & meal plans via Google Gemini.',
  },
]

export default function LandingPage() {
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiClient
      .get('/health/')
      .then((res) => {
        if (active) {
          setHealth(res.data)
          setError('')
        }
      })
      .catch((err) => {
        if (active) {
          const fallback = err.response?.data
          if (fallback) setHealth(fallback)
          setError(
            fallback?.database?.status === 'disconnected'
              ? 'API is running, but MySQL is disconnected. Check backend/.env.'
              : 'Could not reach the backend API at /api/v1/health/.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const dbConnected = health?.database?.status === 'connected'

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <section className="rounded-xl border border-slate-200 bg-white p-8 sm:p-12">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Simple, complete gym management with AI coaching.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            FitGenius brings together member management, trainer assignments,
            memberships, attendance, payment records, workout tracking, and
            Google Gemini fitness planning in one clean platform.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Create Account
            </Link>
            <Link
              to="/login"
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="mb-3 inline-flex rounded-lg bg-slate-100 p-2 text-slate-700">
              <Icon className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{description}</p>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="h-4 w-4 text-slate-600" />
            <h2 className="text-sm font-semibold text-slate-900">System Status</h2>
          </div>
          {loading ? (
            <span className="text-xs text-slate-500">Checking...</span>
          ) : dbConnected ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Connected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
              <XCircle className="h-3.5 w-3.5" /> Attention Needed
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">API</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {loading ? 'Loading...' : health?.service ? `${health.service} (${health.version})` : 'Offline'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              <Database className="h-3 w-3" /> Database
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {loading ? 'Checking...' : health?.database ? `${health.database.engine.toUpperCase()} — ${health.database.status}` : 'Unknown'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Gemini AI</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {loading ? 'Checking...' : health?.ai?.configured ? 'Configured' : 'Not configured'}
            </p>
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            {error}
          </p>
        )}
      </section>
    </div>
  )
}
