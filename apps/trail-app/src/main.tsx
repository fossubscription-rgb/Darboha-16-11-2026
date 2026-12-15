import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AppPrefsProvider } from './i18n/AppPrefsContext'
import { LocaleProvider } from './i18n/LocaleContext'
import './styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <AppPrefsProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AppPrefsProvider>
    </LocaleProvider>
  </StrictMode>,
)
