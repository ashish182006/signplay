import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Tooltip, Legend } from 'recharts'
import { useTranslation } from 'react-i18next'
import { chartPalette } from '../../../styles/chartPalette'
import { ChartTooltip } from './ChartTooltip'
import { EmptyBlock } from '../StateBlocks'

const AXES = [
  { key: 'position', labelKey: 'charts.axisPosition' },
  { key: 'speed', labelKey: 'charts.axisSpeed' },
  { key: 'orientation', labelKey: 'charts.axisOrientation' },
  { key: 'accuracy', labelKey: 'charts.axisAccuracy' },
]

const SERIES_COLORS = [chartPalette.primary, chartPalette.secondary]

/**
 * series: [{ name: string, values: { position, speed, orientation, accuracy } (0..1) }]
 * `name` is already the caller's translated series label (e.g. dashboard.average) —
 * this component only translates the 4 axis labels, which are fixed regardless of caller.
 * A single series needs no legend (the card title names it); 2 series get a legend
 * and the validated categorical slot-2 (orange) so they stay distinguishable.
 */
export function SkillRadarChart({ series }) {
  const { t } = useTranslation()
  const hasSignal = series.some((s) => AXES.some((axis) => (s.values[axis.key] ?? 0) > 0))
  if (!series.length || !hasSignal) {
    return <EmptyBlock title={t('charts.noSignalTitle')} subtitle={t('charts.noSignalSubtitle')} />
  }

  const data = AXES.map((axis) => {
    const row = { axis: t(axis.labelKey) }
    series.forEach((s) => {
      row[s.name] = Math.round((s.values[axis.key] ?? 0) * 100)
    })
    return row
  })

  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke={chartPalette.grid} />
        <PolarAngleAxis dataKey="axis" tick={{ fill: chartPalette.inkSecondary, fontSize: 12, fontWeight: 600 }} />
        <PolarRadiusAxis
          angle={90}
          domain={[0, 100]}
          tick={{ fill: chartPalette.inkMuted, fontSize: 10 }}
          tickFormatter={(v) => `${v}%`}
          axisLine={false}
        />
        {series.map((s, i) => (
          <Radar
            key={s.name}
            name={s.name}
            dataKey={s.name}
            stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
            fill={SERIES_COLORS[i % SERIES_COLORS.length]}
            fillOpacity={i === 0 ? 0.32 : 0.14}
            strokeWidth={2}
          />
        ))}
        <Tooltip content={<ChartTooltip formatter={(v) => `${v}%`} />} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: chartPalette.inkSecondary }} />}
      </RadarChart>
    </ResponsiveContainer>
  )
}
