import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function LoadingBlock({ label = 'Loading data' }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="grid gap-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
      </div>
      <Skeleton className="h-72" />
    </div>
  )
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-12 text-center" data-testid="empty-state">
      <Inbox size={24} className="text-muted" aria-hidden />
      <h3 className="text-base font-semibold">{title}</h3>
      {hint && <p className="max-w-md text-muted">{hint}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ title, detail, onRetry }: { title: string; detail?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="card flex flex-col items-start gap-2 border-danger px-6 py-6" data-testid="error-state">
      <div className="flex items-center gap-2 text-danger">
        <AlertTriangle size={16} aria-hidden />
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      {detail && <p className="text-muted">{detail}</p>}
      {onRetry && (
        <button className="btn" onClick={onRetry}>
          <RefreshCw size={16} aria-hidden /> Retry
        </button>
      )}
    </div>
  )
}
