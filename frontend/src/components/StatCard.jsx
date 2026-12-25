export default function StatCard({ icon: Icon, label, value, hint, accent = 'emerald' }) {
  const accentMap = {
    emerald: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/20',
    sky: 'bg-sky-500/10 text-sky-400 ring-sky-500/20',
    amber: 'bg-amber-500/10 text-amber-400 ring-amber-500/20',
    zinc: 'bg-zinc-800 text-zinc-400 ring-zinc-700',
  }

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 transition hover:border-zinc-700">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
          {hint && <p className="mt-1.5 text-xs text-zinc-400">{hint}</p>}
        </div>
        {Icon && (
          <div className={`rounded-xl p-2.5 ring-1 ${accentMap[accent] || accentMap.emerald}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  )
}
