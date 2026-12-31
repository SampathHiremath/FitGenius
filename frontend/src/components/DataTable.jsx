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
      <div className="rounded-xl border border-slate-200 bg-white">
        <LoadingSpinner label="Loading records..." />
      </div>
    )
  }

  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <p className="text-sm font-semibold text-slate-800">{emptyTitle}</p>
        <p className="mt-1 text-xs text-slate-500">{emptyDescription}</p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={`whitespace-nowrap px-5 py-3 ${col.headerClassName || ''}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row[keyField]} className="hover:bg-slate-50/70">
                {columns.map((col) => (
                  <td key={col.key} className={`px-5 py-3.5 align-middle text-slate-700 ${col.className || ''}`}>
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
