import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { useTranslation } from 'react-i18next'
import { chartPalette } from '../../../styles/chartPalette'
import { ChartTooltip } from './ChartTooltip'
import { attemptsPerDay } from '../../../lib/progress'
import { EmptyBlock } from '../StateBlocks'

export function AttemptsPerDayChart({ attempts }) {
  const { t, i18n } = useTranslation()
  if (!attempts.length) {
    return <EmptyBlock title={t('charts.noActivityTitle')} subtitle={t('charts.noActivitySubtitle')} />
  }

  const grouped = attemptsPerDay(attempts).slice(-21)
  const data = grouped.map((d) => ({
    ...d,
    label: new Date(d.date).toLocaleDateString(i18n.language, { month: 'short', day: 'numeric' }),
  }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={chartPalette.grid} />
        <XAxis
          dataKey="label"
          tick={{ fill: chartPalette.inkMuted, fontSize: 11 }}
          axisLine={{ stroke: chartPalette.axis }}
          tickLine={false}
          minTickGap={16}
        />
        <YAxis allowDecimals={false} tick={{ fill: chartPalette.inkMuted, fontSize: 12 }} axisLine={false} tickLine={false} width={32} />
        <Tooltip
          content={<ChartTooltip formatter={(v) => t('charts.attemptSuffix', { count: v })} />}
          cursor={{ fill: 'rgba(61,125,184,0.08)' }}
        />
        <Bar dataKey="count" name={t('charts.attemptsSeries')} fill={chartPalette.primary} radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  )
}
