import LoadingSpinner from './LoadingSpinner'

export default function DataTable({
  columns,
  rows,
  loading,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or add a new record.',
  keyField = 'id',
}) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40">
        <LoadingSpinner label="Loading records..." />
      </div>
    )
  }

  if (!rows.length) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-12 text-center">
        <p className="text-sm font-semibold text-zinc-200">{emptyTitle}</p>
        <p className="mt-1 text-xs text-zinc-500">{emptyDescription}</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/40">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-zinc-800/80 text-left text-sm">
          <thead className="bg-zinc-900/90 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={`whitespace-nowrap px-5 py-3.5 ${col.headerClassName || ''}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {rows.map((row) => (
              <tr key={row[keyField]} className="transition hover:bg-zinc-800/30">
                {columns.map((col) => (
                  <td key={col.key} className={`px-5 py-3.5 align-middle ${col.className || ''}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
