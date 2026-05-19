import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Link as RouterLink } from 'react-router-dom'
import { startReactDsfr } from '@codegouvfr/react-dsfr/spa'
import './index.css'
import App from './App.tsx'

startReactDsfr({
  defaultColorScheme: 'system',
  Link: RouterLink
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
