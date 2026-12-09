import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark'
const KEY = 'hzl-theme'

function initial(): Theme {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null
  if (saved === 'light' || saved === 'dark') return saved
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const Ctx = createContext<{ theme: Theme; toggle: () => void }>({ theme: 'light', toggle: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initial)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  const toggle = useCallback(() => {
    setTheme((t) => {
      const n = t === 'dark' ? 'light' : 'dark'
      localStorage.setItem(KEY, n)
      return n
    })
  }, [])
  const v = useMemo(() => ({ theme, toggle }), [theme, toggle])
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}
export const useTheme = () => useContext(Ctx)

export interface ChartTokens {
  text: string; muted: string; grid: string; border: string; surface: string
  accent: string; success: string; warning: string; danger: string; info: string
  series: string[]; actual: string; band: string; shutdown: string
}

/** Chart colours come from the CSS tokens of the active theme, never from literals. */
export function useChartTokens(): ChartTokens {
  const { theme } = useTheme()
  return useMemo(() => {
    void theme
    const cs = getComputedStyle(document.documentElement)
    const v = (n: string) => cs.getPropertyValue(n).trim()
    return {
      text: v('--text'), muted: v('--text-muted'), grid: v('--grid'), border: v('--border'), surface: v('--surface'),
      accent: v('--accent'), success: v('--success'), warning: v('--warning'), danger: v('--danger'), info: v('--info'),
      series: [1, 2, 3, 4, 5, 6].map((i) => v(`--series-${i}`)),
      actual: v('--series-actual'), band: v('--band'), shutdown: v('--shutdown'),
    }
  }, [theme])
}
