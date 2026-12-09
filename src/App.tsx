import { Suspense, lazy } from 'react'
import { AppShell } from './components/shell/AppShell'
import { useRoute } from './lib/urlState'
import { LoadingBlock } from './components/ui/States'

const pages = {
  '/': lazy(() => import('./pages/Overview')),
  '/scorecard': lazy(() => import('./pages/Scorecard')),
  '/health': lazy(() => import('./pages/Health')),
  '/materials': lazy(() => import('./pages/Materials')),
  '/reorder': lazy(() => import('./pages/Reorder')),
  '/consumption': lazy(() => import('./pages/Consumption')),
  '/forecast': lazy(() => import('./pages/Forecast')),
  '/plan': lazy(() => import('./pages/PlanVsActual')),
} as const

export default function App() {
  const route = useRoute()
  const Page = pages[route as keyof typeof pages] ?? pages['/']
  return (
    <AppShell>
      <Suspense fallback={<LoadingBlock />}>
        <Page />
      </Suspense>
    </AppShell>
  )
}
