import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Dumbbell, LayoutDashboard, LogOut } from 'lucide-react'
import { getDashboardPathForRole, useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const { info } = useNotification()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    info('You have been signed out.')
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#090b0a]/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <Link to="/" className="flex items-center gap-2.5 text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <Dumbbell className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Fit<span className="text-emerald-400">Genius</span>
          </span>
        </Link>

        <nav className="flex items-center gap-5 text-sm font-medium">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? 'text-emerald-400' : 'text-zinc-400 transition hover:text-white'
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              isActive ? 'text-emerald-400' : 'text-zinc-400 transition hover:text-white'
            }
          >
            About
          </NavLink>

          {isAuthenticated ? (
            <div className="flex items-center gap-3 pl-2">
              <Link
                to={getDashboardPathForRole(user.role)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-rose-500/50 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 pl-2">
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800/80 hover:text-white"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                Get Started
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}
