import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { getDashboardPathForRole, useAuth } from '../context/AuthContext'

export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth()
  const target = isAuthenticated ? getDashboardPathForRole(user.role) : '/login'

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-md flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-bold text-slate-900">Access Denied</h1>
      <p className="mt-2 text-sm text-slate-600">
        Your current role ({user?.role || 'guest'}) does not have permission to view this page.
      </p>
      <Link
        to={target}
        className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
      >
        {isAuthenticated ? 'Go to My Dashboard' : 'Sign In'}
      </Link>
    </div>
  )
}
