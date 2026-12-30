import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Activity,
  Bot,
  CalendarCheck2,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  UserCheck,
  UserCircle,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { getDashboardPathForRole, useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'

function getNavItems(role) {
  const dashboardPath = getDashboardPathForRole(role)
  if (role === 'admin') {
    return [
      { to: dashboardPath, label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/members', label: 'Manage Members', icon: Users },
      { to: '/admin/trainers', label: 'Manage Trainers', icon: UserCheck },
      { to: '/admin/memberships', label: 'Memberships', icon: CreditCard },
      { to: '/admin/payments', label: 'Payments', icon: Wallet },
      { to: '/admin/attendance', label: 'Attendance', icon: CalendarCheck2 },
      { to: '/admin/workouts', label: 'Workouts', icon: Dumbbell },
      { to: '/ai-studio', label: 'AI Studio', icon: Bot },
      { to: '/profile', label: 'My Profile', icon: UserCircle },
    ]
  }
  if (role === 'trainer') {
    return [
      { to: dashboardPath, label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/trainer/members', label: 'Assigned Members', icon: Users },
      { to: '/trainer/attendance', label: 'Attendance', icon: CalendarCheck2 },
      { to: '/trainer/workouts', label: 'Workouts', icon: Dumbbell },
      { to: '/ai-studio', label: 'AI Studio', icon: Bot },
      { to: '/profile', label: 'My Profile', icon: UserCircle },
    ]
  }
  return [
    { to: dashboardPath, label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/member/fitness-profile', label: 'Fitness Profile', icon: Activity },
    { to: '/member/membership', label: 'My Membership', icon: CreditCard },
    { to: '/member/attendance', label: 'My Attendance', icon: CalendarCheck2 },
    { to: '/member/workouts', label: 'My Workouts', icon: Dumbbell },
    { to: '/member/progress', label: 'Progress Charts', icon: Activity },
    { to: '/member/payments', label: 'Payment History', icon: Wallet },
    { to: '/ai-studio', label: 'AI Studio', icon: Bot },
    { to: '/profile', label: 'My Profile', icon: UserCircle },
  ]
}

export default function Sidebar({ mobileOpen, onClose }) {
  const { user, logout } = useAuth()
  const { info } = useNotification()
  const navigate = useNavigate()

  const items = getNavItems(user?.role)

  const handleLogout = async () => {
    await logout()
    info('You have been signed out.')
    navigate('/')
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-zinc-800/80 bg-[#0d100e] transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-zinc-800/80 px-5">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <Dumbbell className="h-4 w-4" />
            </span>
            <span className="text-base font-bold tracking-tight">
              Fit<span className="text-emerald-400">Genius</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-5">
          {items.map((item) => {
            const Icon = item.icon
            if (item.soon) {
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-medium text-zinc-600"
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </div>
              )
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                      : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-zinc-800/80 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-zinc-900/80 p-2.5">
            {user?.profile_photo_url ? (
              <img
                src={user.profile_photo_url}
                alt={user.full_name}
                className="h-9 w-9 rounded-full object-cover ring-1 ring-emerald-500/40"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-300">
                {(user?.first_name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {user?.full_name}
              </p>
              <p className="truncate text-xs capitalize text-emerald-400">
                {user?.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700/80 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}
