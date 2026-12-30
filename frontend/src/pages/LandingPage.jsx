import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Bot,
  CheckCircle2,
  Database,
  Dumbbell,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react'
import apiClient from '../api/client'

const PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Role-Based Access',
    description:
      'Dedicated portals and strict DRF permissions for Admins, Trainers, and Gym Members.',
  },
  {
    icon: Bot,
    title: 'Gemini AI Studio',
    description:
      'Server-side Google Gemini SDK integration for coaching chat, workout plans, and meal suggestions.',
  },
  {
    icon: Dumbbell,
    title: 'Workouts & Progress',
    description:
      'Structured plans, completion tracking, body-weight history, and interactive Recharts analytics.',
  },
  {
    icon: Users,
    title: 'Operations Suite',
    description:
      'Memberships, renewals, attendance check-in/out safeguards, and recorded payment history.',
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
          if (fallback) {
            setHealth(fallback)
          }
          setError(
            fallback?.database?.status === 'disconnected'
              ? 'API is running, but MySQL is disconnected. Verify DB credentials in backend/.env.'
              : 'Could not reach Django API at /api/v1/health/. Start the backend server.'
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
    <div className="mx-auto max-w-6xl px-6 py-16">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900 via-zinc-950 to-emerald-950/30 p-8 sm:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Phase 5 Workouts &amp; Progress Active
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Train smarter with{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
              FitGenius
            </span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-zinc-400 sm:text-lg">
            A full-stack AI-powered gym management platform built with React,
            Django REST Framework, MySQL, JWT authentication, and the official
            Google Gemini API SDK.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              Get Started
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-zinc-700 bg-zinc-900/70 px-5 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-emerald-500/50 hover:text-white"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6 transition hover:border-emerald-500/40 hover:bg-zinc-900"
          >
            <div className="mb-4 inline-flex rounded-xl bg-emerald-500/10 p-2.5 text-emerald-400">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-white">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              {description}
            </p>
          </div>
        ))}
      </section>

      {/* Live Backend & MySQL Connectivity Card */}
      <section
        id="system-status"
        className="mt-12 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-zinc-800 p-2.5 text-emerald-400">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                System Connectivity Check
              </h2>
              <p className="text-sm text-zinc-400">
                Live response from <code className="text-emerald-300">GET /api/v1/health/</code>
              </p>
            </div>
          </div>
          {loading ? (
            <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-300">
              Checking...
            </span>
          ) : dbConnected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              All Core Services Online
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
              <XCircle className="h-3.5 w-3.5" />
              Setup Attention Needed
            </span>
          )}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="text-xs uppercase tracking-wider text-zinc-500">
              Backend API
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              {loading
                ? 'Loading...'
                : health?.service
                  ? `${health.service} (${health.version})`
                  : 'Offline'}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-zinc-500">
              <Database className="h-3.5 w-3.5" />
              Database
            </p>
            <p
              className={`mt-1 text-sm font-semibold ${
                dbConnected ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {loading
                ? 'Checking...'
                : health?.database
                  ? `${health.database.engine.toUpperCase()} — ${health.database.status}`
                  : 'Unknown'}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
            <p className="text-xs uppercase tracking-wider text-zinc-500">
              Gemini AI Key
            </p>
            <p className="mt-1 text-sm font-semibold text-zinc-200">
              {loading
                ? 'Checking...'
                : health?.ai?.configured
                  ? 'Configured (Server-Side)'
                  : 'Not yet set (Phase 6)'}
            </p>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-amber-200">
            {error}
          </p>
        )}
      </section>
    </div>
  )
}
