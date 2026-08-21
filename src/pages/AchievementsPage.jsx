import { useTranslation } from 'react-i18next'
import { WORDS } from '../config/words'
import { useAttempts } from '../hooks/useAttempts'
import { StreakCard } from '../components/achievements/StreakCard'
import { BadgeGrid } from '../components/achievements/BadgeGrid'
import { computeBadges } from '../lib/achievements'

export default function AchievementsPage() {
  const { t } = useTranslation()
  const { progress } = useAttempts()
  const badges = computeBadges(progress, WORDS.length)
  const achievedCount = badges.filter((b) => b.achieved).length

  return (
    <>
      <StreakCard streak={progress.streak} />

      <div className="section-heading">
        <h2>{t('achievements.title')}</h2>
        <p>{t('achievements.earnedCount', { count: achievedCount, total: badges.length })}</p>
      </div>
      <BadgeGrid badges={badges} />
    </>
  )
}
