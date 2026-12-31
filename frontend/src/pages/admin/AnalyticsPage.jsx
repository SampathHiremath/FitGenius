import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Bot, CalendarCheck2, CreditCard, Dumbbell, UserCheck, Users, Wallet } from 'lucide-react'
import apiClient from '../../api/client'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatCard from '../../components/StatCard'
import { useNotification } from '../../context/NotificationContext'
import { extractApiError } from '../../utils/errorMessage'

const PIE_COLORS = ['#2563eb', '#16a34a', '#d97706', '#dc2626']

export default function AnalyticsPage() {
  const { error: showError } = useNotification()
  const [dash, setDash] = useState(null)
  const [memberships, setMemberships] = useState(null)
  const [attendance, setAttendance] = useState(null)
  const [revenue, setRevenue] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      apiClient.get('/analytics/dashboard/'),
      apiClient.get('/analytics/memberships/'),
      apiClient.get('/analytics/attendance/'),
      apiClient.get('/analytics/revenue/'),
    ])
      .then(([d, m, a, r]) => {
        setDash(d.data)
        setMemberships(m.data)
        setAttendance(a.data)
        setRevenue(r.data)
      })
      .catch((err) => showError(extractApiError(err, 'Failed to load analytics.')))
      .finally(() => setLoading(false))
  }, [showError])

  if (loading) return <LoadingSpinner label="Loading analytics..." />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reports &amp; Analytics</h1>
        <p className="mt-1 text-sm text-slate-500">
          Live operational reports aggregated from MySQL across all modules.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total Members" value={dash?.total_members ?? 0} hint={`${dash?.active_memberships ?? 0} active subs`} />
        <StatCard icon={UserCheck} label="Trainers" value={dash?.total_trainers ?? 0} hint={`${dash?.available_trainers ?? 0} available`} />
        <StatCard icon={Wallet} label="Monthly Revenue" value={`₹${(dash?.monthly_revenue ?? 0).toFixed(2)}`} hint={`Total: ₹${(dash?.total_revenue ?? 0).toFixed(2)}`} />
        <StatCard icon={CalendarCheck2} label="This Month Visits" value={dash?.this_month_visits ?? 0} hint={`${dash?.today_check_ins ?? 0} today`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={CreditCard} label="Expired Memberships" value={dash?.expired_memberships ?? 0} hint={`${dash?.pending_memberships ?? 0} pending`} />
        <StatCard icon={Dumbbell} label="Workout Plans" value={dash?.workout_plans_count ?? 0} hint={`${dash?.logged_workouts_count ?? 0} workouts logged`} />
        <StatCard icon={Bot} label="AI Conversations" value={dash?.ai_conversations_count ?? 0} hint={`${dash?.ai_saved_plans_count ?? 0} saved AI plans`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Monthly Revenue (Last 6 Months)</h2>
          {revenue?.monthly_trend?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenue.monthly_trend}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis dataKey="month" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: 8 }} />
                  <Bar dataKey="revenue" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-slate-500">Record completed payments to see revenue trends.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Attendance Trend (Last 14 Days)</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={attendance?.daily_trend || []}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={10} />
                <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: 8 }} />
                <Line type="monotone" dataKey="visits" stroke="#0f172a" strokeWidth={2} dot={{ fill: '#0f172a' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Memberships by Status</h2>
          {memberships?.by_status?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={memberships.by_status} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={85} label>
                    {memberships.by_status.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-slate-500">No subscriptions created yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">Revenue by Payment Method</h2>
          {revenue?.by_method?.length ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenue.by_method}>
                  <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis dataKey="method" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: 8 }} />
                  <Bar dataKey="total" fill="#0f172a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-16 text-center text-xs text-slate-500">No completed payments yet.</p>
          )}
        </section>
      </div>
    </div>
  )
}
