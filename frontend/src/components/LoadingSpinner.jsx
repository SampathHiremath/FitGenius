import { Loader2 } from 'lucide-react'

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 text-zinc-400">
      <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
      {label && <p className="text-sm font-medium">{label}</p>}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090b0a]">
        {content}
      </div>
    )
  }

  return <div className="flex items-center justify-center py-12">{content}</div>
}
