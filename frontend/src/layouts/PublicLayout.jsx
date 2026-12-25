import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#090b0a] text-zinc-100">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-zinc-800/80 py-6 text-center text-xs text-zinc-500">
        FitGenius – AI-Powered Gym Management System &middot; Informational AI
        guidance only, not medical advice.
      </footer>
    </div>
  )
}
