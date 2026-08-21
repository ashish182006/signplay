import { useTranslation } from 'react-i18next'
import { useAttempts } from '../hooks/useAttempts'
import { StatCard, StatGrid } from '../components/shared/StatCard'
import { ChartCard } from '../components/shared/ChartCard'
import { EmptyBlock } from '../components/shared/StateBlocks'
import { AccuracyOverTimeChart } from '../components/shared/charts/AccuracyOverTimeChart'
import { PerSignBarChart } from '../components/shared/charts/PerSignBarChart'
import { AttemptsPerDayChart } from '../components/shared/charts/AttemptsPerDayChart'
import { SkillRadarChart } from '../components/shared/charts/SkillRadarChart'
import { averageSignals } from '../lib/progress'
import { formatPercent } from '../lib/format'

export default function DashboardPage() {
  const { t } = useTranslation()
  const { progress, clearAttempts } = useAttempts()

  if (!progress.totalAttempts) {
    return (
      <EmptyBlock
        title={t('dashboard.emptyTitle')}
        subtitle={t('dashboard.emptySubtitle', { learnPractice: t('nav.learnPractice') })}
      />
    )
  }

  const overallSignals = averageSignals(progress.attempts)

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <button
          className="btn-danger"
          onClick={() => {
            if (confirm(t('dashboard.clearConfirm'))) clearAttempts()
          }}
        >
          {t('dashboard.clearButton')}
        </button>
      </div>

      <StatGrid>
        <StatCard label={t('dashboard.signsLearned')} value={progress.signsLearned} sub={t('dashboard.signsLearnedSub')} />
        <StatCard label={t('dashboard.totalAttempts')} value={progress.totalAttempts} />
        <StatCard label={t('dashboard.bestAccuracy')} value={formatPercent(progress.bestScore)} sub={t('dashboard.bestAccuracySub')} />
        <StatCard label={t('dashboard.averageScore')} value={formatPercent(progress.avgScore)} sub={t('dashboard.averageScoreSub')} />
        <StatCard label={t('dashboard.currentStreak')} value={t('achievements.day', { count: progress.streak })} />
      </StatGrid>

      <div className="chart-grid">
        <ChartCard title={t('dashboard.chartAccuracyTitle')} caption={t('dashboard.chartAccuracyCaption')}>
          <AccuracyOverTimeChart attempts={progress.attempts} />
        </ChartCard>
        <ChartCard title={t('dashboard.chartPerSignTitle')} caption={t('dashboard.chartPerSignCaption')}>
          <PerSignBarChart bestPerWord={progress.bestPerWord} />
        </ChartCard>
        <ChartCard title={t('dashboard.chartAttemptsTitle')} caption={t('dashboard.chartAttemptsCaption')}>
          <AttemptsPerDayChart attempts={progress.attempts} />
        </ChartCard>
        <ChartCard title={t('dashboard.chartCoachingTitle')} caption={t('dashboard.chartCoachingCaption')}>
          <SkillRadarChart series={[{ name: t('dashboard.average'), values: overallSignals }]} />
        </ChartCard>
      </div>
    </>
  )
}
