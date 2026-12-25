const PHASES = [
  { name: 'Phase 1', scope: 'Django + MySQL + React/Vite/Tailwind foundation', status: 'Done' },
  { name: 'Phase 2', scope: 'Custom User, JWT auth, password reset, profiles, RBAC', status: 'Done' },
  { name: 'Phase 3', scope: 'Admin, Trainer, and Member management APIs & UI', status: 'Active' },
  { name: 'Phase 4', scope: 'Memberships, recorded payments, and attendance tracking', status: 'Upcoming' },
  { name: 'Phase 5', scope: 'Workout plans, schedules, and Recharts progress tracking', status: 'Upcoming' },
  { name: 'Phase 6', scope: 'Google Gemini SDK chatbot, workout & nutrition generators', status: 'Upcoming' },
  { name: 'Phase 7', scope: 'Analytics dashboards, full tests, docs, and polish', status: 'Upcoming' },
]

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-3xl font-bold tracking-tight text-white">
        About FitGenius
      </h1>
      <p className="mt-4 text-base leading-relaxed text-zinc-400">
        FitGenius is designed as a clean, modular, industry-standard Python
        Full-Stack &amp; Generative AI gym management platform. Every feature is
        built incrementally, backed by MySQL via Django ORM, secured with JWT
        authentication, and powered server-side by the official Google Gemini
        Python SDK.
      </p>

      <div className="mt-10 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50">
        <div className="border-b border-zinc-800 px-6 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
            Phased Roadmap
          </h2>
        </div>
        <ul className="divide-y divide-zinc-800/80">
          {PHASES.map((phase) => (
            <li
              key={phase.name}
              className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
            >
              <div>
                <p className="text-sm font-semibold text-white">{phase.name}</p>
                <p className="text-sm text-zinc-400">{phase.scope}</p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  phase.status === 'Active'
                    ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : phase.status === 'Done'
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-zinc-800 text-zinc-400'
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
