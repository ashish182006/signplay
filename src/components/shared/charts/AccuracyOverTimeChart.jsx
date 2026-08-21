import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { useTranslation } from 'react-i18next'
import { chartPalette } from '../../../styles/chartPalette'
import { ChartTooltip } from './ChartTooltip'
import { formatDate } from '../../../lib/format'
import { translateWord } from '../../../lib/wordLookup'
import { EmptyBlock } from '../StateBlocks'

export function AccuracyOverTimeChart({ attempts }) {
  const { t, i18n } = useTranslation()
  if (!attempts.length) {
    return <EmptyBlock title={t('charts.noAttemptsTitle')} subtitle={t('charts.noAttemptsSubtitle')} />
  }

  const data = attempts.map((a) => ({
    label: formatDate(a.timestamp, i18n.language),
    score: Math.round(a.score * 100),
    word: translateWord(t, a.word),
  }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={chartPalette.grid} />
        <XAxis
          dataKey="label"
          tick={{ fill: chartPalette.inkMuted, fontSize: 12 }}
          axisLine={{ stroke: chartPalette.axis }}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis
          domain={[0, 100]}
          tickFormatter={(v) => `${v}%`}
          tick={{ fill: chartPalette.inkMuted, fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={44}
        />
        <Tooltip
          content={
            <ChartTooltip
              formatter={(v) => `${v}%`}
              labelFormatter={(label, payload) =>
                payload?.[0]?.payload?.word ? `${payload[0].payload.word} · ${label}` : label
              }
            />
          }
        />
        <Line
          type="monotone"
          dataKey="score"
          name={t('charts.accuracySeries')}
          stroke={chartPalette.primary}
          strokeWidth={2}
          dot={{ r: 3, fill: chartPalette.primary, strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
