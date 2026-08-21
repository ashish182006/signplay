import { useTranslation } from 'react-i18next'

export function StreakCard({ streak }) {
  const { t } = useTranslation()
  return (
    <div className="card streak-hero">
      <span className="flame" aria-hidden="true">
        {streak > 0 ? '🔥' : '💤'}
      </span>
      <div>
        <div className="streak-count">{t('achievements.day', { count: streak })}</div>
        <div className="streak-label">{streak > 0 ? t('achievements.streakActive') : t('achievements.streakInactive')}</div>
      </div>
    </div>
  )
}
