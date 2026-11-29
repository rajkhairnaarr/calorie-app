import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import './index.css'

const update = registerSW({
  // ask first: a silent reload could lose a half-typed entry
  onNeedRefresh() {
    if (confirm('a new version of dusk is ready. reload now?')) void update(true)
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
