import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import { useChartTokens } from '../../lib/theme'

/** Thin wrapper: applies token colours, shared axis styling and an accessible label. */
export function EChart({ option, height = 280, label }: { option: EChartsOption; height?: number; label: string }) {
  const t = useChartTokens()
  const base: EChartsOption = {
    color: t.series,
    textStyle: { fontFamily: 'inherit', color: t.muted },
    animation: false,
    grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
    legend: { top: 0, textStyle: { color: t.muted }, icon: 'roundRect', itemHeight: 8 },
    tooltip: { trigger: 'axis', backgroundColor: t.surface, borderColor: t.border, textStyle: { color: t.text }, confine: true },
  }
  return (
    <div role="img" aria-label={label} data-testid="chart">
      <ReactECharts option={{ ...base, ...option }} style={{ height }} notMerge opts={{ renderer: 'canvas' }} />
    </div>
  )
}

export const axisStyle = (t: ReturnType<typeof useChartTokens>) => ({
  axisLine: { lineStyle: { color: t.border } },
  axisLabel: { color: t.muted },
  splitLine: { lineStyle: { color: t.grid } },
})

/** Compact axis number: 12.5k, 1.2M. */
export const compact = (v: number) =>
  Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(Math.abs(v) >= 1e4 ? 0 : 1)}k` : String(Math.round(v))
