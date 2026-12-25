import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { getDashboardPathForRole, useAuth } from '../context/AuthContext'

export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth()
  const target = isAuthenticated ? getDashboardPathForRole(user.role) : '/login'

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400 ring-1 ring-rose-500/30">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-bold text-white">Access Denied</h1>
      <p className="mt-2 text-sm text-zinc-400">
        Your current role ({user?.role || 'guest'}) does not have permission to view
        this page.
      </p>
      <Link
        to={target}
        className="mt-6 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
      >
        {isAuthenticated ? 'Go to My Dashboard' : 'Sign In'}
      </Link>
    </div>
  )
}
