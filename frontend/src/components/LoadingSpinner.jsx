import { Loader2 } from 'lucide-react'

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-2.5 text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
      {label && <p className="text-sm font-medium">{label}</p>}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        {content}
      </div>
    )
  }

  return <div className="flex items-center justify-center py-12">{content}</div>
}
