/** Tiny inline trend drawn as SVG (cheap enough for 25 tiles); colour is a token class. */
export function Sparkline({ values, className = 'text-muted' }: { values: number[]; className?: string }) {
  if (values.length < 2) return <div className="h-6" aria-hidden />
  const w = 96
  const h = 24
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - min) / span) * (h - 4)).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className={className} aria-hidden="true">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
