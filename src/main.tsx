import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { applyStoredAccents } from './pixelAccents'
import { applyStoredPalette } from './theme'
import './fonts.css'
import './index.css'

applyStoredPalette()
applyStoredAccents()

const root = document.getElementById('root')

if (!root) {
  throw new Error('Root element was not found.')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
