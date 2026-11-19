import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
// Defensive global: some deployed bundles referenced a missing `rounded` identifier.
// Define it globally to avoid runtime ReferenceErrors until the root cause is fully cleared.
if (typeof window !== 'undefined' && typeof window.rounded === 'undefined') {
  window.rounded = 0
}
console.log('App starting...')

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Service worker registration failed', error)))
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
