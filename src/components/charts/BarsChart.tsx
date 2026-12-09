import type { EChartsOption } from 'echarts'
import { useChartTokens } from '../../lib/theme'
import { EChart, axisStyle, compact } from './EChart'

export interface BarSeries { name: string; data: (number | null)[]; type?: 'bar' | 'line'; color?: 'accent' | 'actual' | 'warning' | 'danger' | 'success'; stack?: string }

export function BarsChart({ categories, series, unit, height = 280, label, horizontal = false, formatter }: {
  categories: string[]; series: BarSeries[]; unit: string; height?: number; label: string; horizontal?: boolean; formatter?: (v: number) => string
}) {
  const t = useChartTokens()
  const ax = axisStyle(t)
  const fmt = formatter ?? compact
  const colors: Record<string, string> = { accent: t.accent, actual: t.actual, warning: t.warning, danger: t.danger, success: t.success }
  const cat = { type: 'category' as const, data: categories, ...ax, axisLabel: { ...ax.axisLabel, hideOverlap: true } }
  const val = { type: 'value' as const, name: unit, nameTextStyle: { color: t.muted }, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => fmt(v) } }
  const option: EChartsOption = {
    xAxis: horizontal ? val : cat,
    yAxis: horizontal ? { ...cat, inverse: true } : val,
    series: series.map((s, i) => ({
      name: s.name, type: s.type ?? 'bar', data: s.data, stack: s.stack, barMaxWidth: 28, symbol: 'none',
      itemStyle: { color: s.color ? colors[s.color] : t.series[i % 6], borderRadius: s.type === 'line' ? 0 : [3, 3, 0, 0] },
      lineStyle: { color: s.color ? colors[s.color] : t.series[i % 6], width: 2 },
    })),
    tooltip: { trigger: 'axis', confine: true, backgroundColor: t.surface, borderColor: t.border, textStyle: { color: t.text },
      valueFormatter: (v: unknown) => (typeof v === 'number' ? `${v.toLocaleString('en-IN', { maximumFractionDigits: 1 })} ${unit}`.trim() : String(v)) },
    legend: { top: 0, textStyle: { color: t.muted }, icon: 'roundRect', itemHeight: 8, show: series.length > 1 },
  }
  return <EChart option={option} height={height} label={label} />
}
