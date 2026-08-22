import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher } from './LanguageSwitcher'
import { TtsToggle } from '../shared/TtsToggle'

// "SignPlay", "SP", and the team credit are proper names/nouns — not
// translated, same as a brand or a person's name never changes across
// languages in any real product.
const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.learnPractice', icon: '✋', end: true },
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: '📊' },
  { to: '/achievements', labelKey: 'nav.achievements', icon: '🏅' },
]

export function Layout() {
  const { t } = useTranslation()

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            SP
          </span>
          SignPlay
        </div>
        <nav aria-label={t('nav.main')}>
          <ul className="tab-nav">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} className={({ isActive }) => `tab-link${isActive ? ' active' : ''}`}>
                  <span aria-hidden="true">{item.icon}</span>
                  {t(item.labelKey)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="topbar-controls">
          <TtsToggle />
          <LanguageSwitcher />
        </div>
      </header>

      <main className="page-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        <strong>Team MIGA</strong> — Pranav S (Lead), Ashish, Purva, Pranav B
      </footer>
    </div>
  )
}
