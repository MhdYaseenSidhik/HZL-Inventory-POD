import type { EChartsOption } from 'echarts'
import { useChartTokens } from '../../lib/theme'
import { EChart, axisStyle, compact } from './EChart'
import { shutdownSpans } from '../../data/selectors/forecast'

export interface DailyLine {
  name: string
  /** date -> value; missing dates plot as gaps */
  data: Map<string, number | null>
  kind?: 'actual' | 'forecast' | 'average' | 'backtest'
}
export interface DailyBand { lower: Map<string, number>; upper: Map<string, number>; name: string }

interface Props {
  dates: string[]
  lines: DailyLine[]
  band?: DailyBand
  shutdown?: Set<string>
  unit: string
  height?: number
  brush?: boolean
  label: string
}

/** Daily chart: lines, optional lower-upper band, planned-shutdown shading, optional date brush. */
export function DailyChart({ dates, lines, band, shutdown, unit, height = 320, brush = false, label }: Props) {
  const t = useChartTokens()
  const ax = axisStyle(t)
  const spans = shutdown ? shutdownSpans(dates, shutdown) : []
  const colorOf = (k?: string, i = 0) =>
    k === 'actual' ? t.actual : k === 'forecast' ? t.accent : k === 'backtest' ? t.warning : k === 'average' ? t.series[1 + (i % 4)] : t.series[i % 6]

  const series: NonNullable<EChartsOption['series']> = []
  if (band) {
    series.push(
      { name: `${band.name} lower`, type: 'line', stack: 'band', symbol: 'none', lineStyle: { opacity: 0 }, data: dates.map((d) => band.lower.get(d) ?? null), tooltip: { show: false } },
      { name: band.name, type: 'line', stack: 'band', symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { color: t.band },
        data: dates.map((d) => (band.upper.has(d) && band.lower.has(d) ? (band.upper.get(d)! - band.lower.get(d)!) : null)) },
    )
  }
  lines.forEach((l, i) =>
    series.push({
      name: l.name, type: 'line', symbol: 'none', showSymbol: false, connectNulls: false,
      lineStyle: { width: l.kind === 'average' ? 1.5 : 2, type: l.kind === 'backtest' ? 'dashed' : 'solid', color: colorOf(l.kind, i) },
      itemStyle: { color: colorOf(l.kind, i) },
      data: dates.map((d) => l.data.get(d) ?? null),
      ...(i === 0 && spans.length
        ? { markArea: { silent: true, itemStyle: { color: t.shutdown }, label: { show: false }, data: spans.map(([a, b]) => [{ xAxis: a, name: 'Planned shutdown' }, { xAxis: b }]) } }
        : {}),
    }),
  )

  const option: EChartsOption = {
    xAxis: { type: 'category', data: dates, boundaryGap: false, ...ax, axisLabel: { ...ax.axisLabel, hideOverlap: true } },
    yAxis: { type: 'value', name: unit, nameTextStyle: { color: t.muted }, ...ax, axisLabel: { ...ax.axisLabel, formatter: (v: number) => compact(v) } },
    series,
    legend: { top: 0, textStyle: { color: t.muted }, icon: 'roundRect', itemHeight: 8, data: lines.map((l) => l.name).concat(band ? [band.name] : []) },
    tooltip: {
      trigger: 'axis', confine: true, backgroundColor: t.surface, borderColor: t.border, textStyle: { color: t.text },
      formatter: (p: unknown) => {
        const items = p as { axisValue: string; seriesName: string; value: number | null; marker: string }[]
        const d = items[0]?.axisValue
        const rows = items.filter((i) => !i.seriesName.endsWith(' lower') && i.seriesName !== band?.name && i.value != null)
          .map((i) => `${i.marker} ${i.seriesName}: <b>${Number(i.value).toLocaleString('en-IN', { maximumFractionDigits: 1 })} ${unit}</b>`)
        if (band && d && band.lower.has(d)) rows.push(`${band.name}: ${band.lower.get(d)!.toLocaleString('en-IN', { maximumFractionDigits: 1 })} to ${band.upper.get(d)!.toLocaleString('en-IN', { maximumFractionDigits: 1 })} ${unit}`)
        if (d && shutdown?.has(d)) rows.push('Planned shutdown day')
        return `${d}<br/>${rows.join('<br/>')}`
      },
    },
    dataZoom: brush
      ? [{ type: 'slider', height: 24, bottom: 4, borderColor: t.border, textStyle: { color: t.muted } }, { type: 'inside' }]
      : undefined,
    grid: { left: 8, right: 16, top: 40, bottom: brush ? 44 : 8, containLabel: true },
  }
  return <EChart option={option} height={height} label={label} />
}
