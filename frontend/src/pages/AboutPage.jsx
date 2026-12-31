const PHASES = [
  { name: 'Phase 1', scope: 'Django + MySQL + React/Vite/Tailwind setup', status: 'Done' },
  { name: 'Phase 2', scope: 'Custom User, JWT auth, password reset, profiles, RBAC', status: 'Done' },
  { name: 'Phase 3', scope: 'Admin, Trainer, and Member management APIs & UI', status: 'Done' },
  { name: 'Phase 4', scope: 'Memberships, recorded payments, and attendance tracking', status: 'Done' },
  { name: 'Phase 5', scope: 'Workout plans, schedules, and Recharts progress tracking', status: 'Done' },
  { name: 'Phase 6', scope: 'Google Gemini SDK chatbot, workout & nutrition generators', status: 'Done' },
  { name: 'Phase 7', scope: 'Analytics dashboard, full tests, docs, and final polish', status: 'Done' },
]

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">About FitGenius</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        FitGenius is a modular Python Full-Stack and Generative AI gym management
        application built with React, Django REST Framework, MySQL, JWT
        authentication, and the official Google Gemini Python SDK.
      </p>

      <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Development Phases
          </h2>
        </div>
        <ul className="divide-y divide-slate-100">
          {PHASES.map((phase) => (
            <li key={phase.name} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">{phase.name}</p>
                <p className="text-xs text-slate-500">{phase.scope}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  phase.status === 'Active'
                    ? 'bg-blue-50 text-blue-700'
                    : phase.status === 'Done'
                      ? 'bg-green-50 text-green-700'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {phase.status}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
