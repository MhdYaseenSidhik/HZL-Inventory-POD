import type { ReactNode } from 'react'
import type { Tone } from '../../data/selectors/kpi'

export function Section({ title, subtitle, actions, children }: { title: string; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}

const TONE: Record<string, string> = {
  success: 'bg-successSoft text-success', warning: 'bg-warningSoft text-warning', danger: 'bg-dangerSoft text-danger',
  info: 'bg-infoSoft text-info', neutral: 'bg-surface2 text-muted', accent: 'bg-accentSoft text-accent',
}
export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof TONE; children: ReactNode }) {
  return <span className={`badge ${TONE[tone]}`}>{children}</span>
}

export const priorityTone = (p: string) => (p === 'HIGH' ? 'danger' : p === 'MEDIUM' ? 'warning' : 'neutral')
export const statusTone = (s: string) => (s === 'CRITICAL_SHORTAGE' ? 'danger' : s === 'UNDERSTOCK' ? 'warning' : 'success')
export const critTone = (c: string) => (c === 'VITAL' ? 'accent' : c === 'ESSENTIAL' ? 'info' : 'neutral')
export const label = (s: string) => s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())

export const TONE_CLASS: Record<Tone, string> = {
  good: 'text-success', bad: 'text-danger', neutral: 'text-muted', flat: 'text-muted',
}

export function Segmented<T extends string>({ value, options, onChange, label: aria }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={aria}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warning'; children: ReactNode }) {
  return <div role="note" className={`rounded-sm px-3 py-2 ${tone === 'warning' ? 'bg-warningSoft text-ink' : 'bg-infoSoft text-ink'}`}>{children}</div>
}
