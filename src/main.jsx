import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './i18n'
import './styles/fonts.generated.css'
import './styles/fonts.css'
import './styles/theme.css'

if (import.meta.env.DEV) {
  import('./lib/preprocess.selftest.js').then(({ runPreprocessSelfTest }) => {
    try {
      runPreprocessSelfTest()
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err)
    }
  })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
