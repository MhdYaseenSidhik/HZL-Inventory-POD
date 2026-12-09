import { useState, type ReactNode } from 'react'
import { BarChart3, Boxes, CalendarRange, ClipboardList, Gauge, LineChart, Menu, Moon, PackageSearch, ReceiptText, Sun, TrendingUp, X } from 'lucide-react'
import { useTheme } from '../../lib/theme'
import { href, useRoute } from '../../lib/urlState'
import { useCore } from '../../data/CoreData'
import { formatDate } from '../../data/format'

export const ROUTES = [
  { path: '/', label: 'Overview', icon: Gauge },
  { path: '/scorecard', label: 'KPI scorecard', icon: ClipboardList },
  { path: '/health', label: 'Inventory health', icon: Boxes },
  { path: '/materials', label: 'Materials', icon: PackageSearch },
  { path: '/reorder', label: 'Replenishment', icon: ReceiptText },
  { path: '/consumption', label: 'Daily consumption', icon: LineChart },
  { path: '/forecast', label: 'Demand forecast', icon: TrendingUp },
  { path: '/plan', label: 'Plan vs actual', icon: BarChart3 },
] as const

export function AppShell({ children }: { children: ReactNode }) {
  const route = useRoute()
  const { theme, toggle } = useTheme()
  const { manifest } = useCore()
  const [open, setOpen] = useState(false)

  const nav = (
    <nav aria-label="Screens" className="flex flex-col gap-1">
      {ROUTES.map((r) => {
        const active = route === r.path
        const Icon = r.icon
        return (
          <a key={r.path} href={href(r.path)} aria-current={active ? 'page' : undefined} onClick={() => setOpen(false)}
            className={`flex h-ctl items-center gap-3 rounded-sm px-3 font-medium ${active ? 'bg-accentSoft text-accent' : 'text-muted hover:bg-surface2 hover:text-ink'}`}
            style={{ transition: 'background var(--motion), color var(--motion)', color: active ? 'var(--accent)' : undefined }}>
            <Icon size={16} aria-hidden /> {r.label}
          </a>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[var(--sidebar-w)_1fr]">
      <aside className="hidden border-r border-line bg-surface p-4 lg:block">
        <div className="mb-6 flex items-center gap-2 px-2">
          <CalendarRange size={20} className="text-accent" aria-hidden />
          <div>
            <div className="font-semibold leading-tight">HZL Inventory</div>
            <div className="text-xs text-muted">Plant 1 · HZL_DEMO_01</div>
          </div>
        </div>
        {nav}
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <button type="button" className="btn !px-3" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? <X size={16} /> : <Menu size={16} />}
            </button>
            <span className="font-semibold">HZL Inventory</span>
          </div>
          <div className="hidden text-muted lg:block">AI-based inventory control &amp; management</div>
          <div className="flex items-center gap-3">
            <span className="rounded-sm bg-warningSoft px-2 py-1 text-xs font-medium" data-testid="asof">As of {formatDate(manifest.asOf)}</span>
            <button type="button" className="btn !px-3" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>
        {open && <div className="border-b border-line bg-surface p-4 lg:hidden">{nav}</div>}
        <main className="mx-auto w-full max-w-content px-4 py-6 sm:px-6">
          {children}
          <footer className="mt-12 border-t border-line pt-4 text-xs text-muted" data-testid="disclaimer">
            <strong className="font-semibold text-ink">Simulated POC.</strong> {manifest.disclaimer} Data as of {formatDate(manifest.asOf)} · schema v{manifest.schemaVersion} · generated {manifest.generatedAt.slice(0, 10)}.
          </footer>
        </main>
      </div>
    </div>
  )
}
