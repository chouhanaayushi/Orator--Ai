import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Installable web app; never cache API or user audio.
if (import.meta.env.PROD && "serviceWorker" in navigator && window.isSecureContext) {
  void navigator.serviceWorker.register(import.meta.env.BASE_URL + "orator-sw.js").catch((error:unknown) => console.warn("Orator offline page unavailable", error));
}
