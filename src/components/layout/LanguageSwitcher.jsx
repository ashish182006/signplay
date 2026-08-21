import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

// Each language shows its own name in its own script, never translated —
// the same convention every major app uses (a Hindi speaker scans for
// "हिन्दी", not for whatever "Hindi" happens to be called in whichever
// language the UI is currently showing). To add a language, add a row here
// AND register its translation.json in src/i18n.js — see that file's header
// comment for the full add-a-language path.
const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'bn', name: 'বাংলা' },
  { code: 'mr', name: 'मराठी' },
  { code: 'te', name: 'తెలుగు' },
  { code: 'ta', name: 'தமிழ்' },
  { code: 'gu', name: 'ગુજરાતી' },
  { code: 'kn', name: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'മലയാളം' },
  { code: 'ur', name: 'اردو' },
]

// Languages written right-to-left. Urdu is the only one bundled today — see
// theme.css's "RTL support" section for exactly what toggling dir="rtl"
// changes here (mirrored layout for the chrome around the content) and what
// it deliberately doesn't attempt (recharts' internal SVG layout isn't
// RTL-aware, so the dashboard's charts stay LTR regardless of language).
const RTL_LANGUAGES = new Set(['ur'])

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  // fonts.css's per-language font-family rules key off <html lang="...">,
  // and both attributes are the right accessibility signal regardless —
  // kept in sync here so every language change (including the one restored
  // from localStorage on first load) updates immediately.
  useEffect(() => {
    document.documentElement.lang = i18n.language
    document.documentElement.dir = RTL_LANGUAGES.has(i18n.language) ? 'rtl' : 'ltr'
  }, [i18n.language])

  useEffect(() => {
    if (!open) return undefined
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const current = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0]

  return (
    <div className="language-switcher" ref={containerRef}>
      <button
        type="button"
        className="language-switcher-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('language.switcherAria')}
      >
        <span aria-hidden="true">🌐</span>
        <span>{current.name}</span>
      </button>
      {open && (
        <ul className="language-switcher-menu" role="listbox" aria-label={t('language.label')}>
          {LANGUAGES.map((lang) => (
            <li key={lang.code}>
              <button
                type="button"
                role="option"
                aria-selected={lang.code === i18n.language}
                className={lang.code === i18n.language ? 'active' : ''}
                dir={RTL_LANGUAGES.has(lang.code) ? 'rtl' : 'ltr'}
                onClick={() => {
                  i18n.changeLanguage(lang.code)
                  setOpen(false)
                }}
              >
                {lang.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
