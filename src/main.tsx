import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import App from './App'
import { ThemeProvider } from './lib/theme'
import { CoreLoader } from './data/CoreData'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <CoreLoader><App /></CoreLoader>
    </ThemeProvider>
  </StrictMode>,
)
