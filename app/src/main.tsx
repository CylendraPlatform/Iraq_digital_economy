import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const rootEl = document.getElementById('root')
if (rootEl) {
  createRoot(rootEl).render(<App />)
  // Mark ready after paint so a render crash still allows the HTML boot fallback.
  requestAnimationFrame(() => {
    if (rootEl.childElementCount > 0) {
      rootEl.dataset.appReady = '1'
    }
  })
}
