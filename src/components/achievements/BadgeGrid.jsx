import { useTranslation } from 'react-i18next'

export function BadgeGrid({ badges }) {
  const { t } = useTranslation()
  return (
    <div className="badge-grid">
      {badges.map((badge) => (
        <div key={badge.id} className={`card badge-card${badge.achieved ? ' achieved' : ''}`}>
          <span className="badge-icon" aria-hidden="true">
            {badge.icon}
          </span>
          <div>
            <h4>{t(badge.labelKey)}</h4>
            <p>{t(badge.descriptionKey, badge.descriptionParams)}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
