import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

const AUTO_DISMISS_MS = 4500

/** badges: newly-unlocked badge objects (from achievements.computeBadges). onDismiss(id): called when one should be removed. */
export function BadgeUnlockToastStack({ badges, onDismiss }) {
  if (!badges.length) return null
  return (
    <div className="badge-toast-stack" role="status" aria-live="polite">
      {badges.map((badge) => (
        <BadgeUnlockToast key={badge.id} badge={badge} onDismiss={() => onDismiss(badge.id)} />
      ))}
    </div>
  )
}

function BadgeUnlockToast({ badge, onDismiss }) {
  const { t } = useTranslation()
  useEffect(() => {
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS)
    return () => clearTimeout(timer)
  }, [onDismiss])

  return (
    <div className="badge-toast" onClick={onDismiss}>
      <span className="badge-toast-icon" aria-hidden="true">
        {badge.icon}
      </span>
      <div>
        <span className="badge-toast-kicker">{t('achievements.unlocked')}</span>
        <strong>{t(badge.labelKey)}</strong>
      </div>
    </div>
  )
}
