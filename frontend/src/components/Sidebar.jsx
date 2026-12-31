import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Activity,
  BarChart3,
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
      { to: '/admin/members', label: 'Members', icon: Users },
      { to: '/admin/trainers', label: 'Trainers', icon: UserCheck },
      { to: '/admin/memberships', label: 'Memberships', icon: CreditCard },
      { to: '/admin/payments', label: 'Payments', icon: Wallet },
      { to: '/admin/attendance', label: 'Attendance', icon: CalendarCheck2 },
      { to: '/admin/workouts', label: 'Workouts', icon: Dumbbell },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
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
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5">
          <Link to="/" className="flex items-center gap-2 text-slate-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
              <Dumbbell className="h-4 w-4" />
            </span>
            <span className="text-base font-bold tracking-tight">FitGenius</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-slate-200 p-3.5">
          <div className="mb-2.5 flex items-center gap-2.5 rounded-lg bg-slate-50 p-2">
            {user?.profile_photo_url ? (
              <img
                src={user.profile_photo_url}
                alt={user.full_name}
                className="h-8 w-8 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                {(user?.first_name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">
                {user?.full_name}
              </p>
              <p className="truncate text-[11px] capitalize text-slate-500">
                {user?.role}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}
