import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'
import { useTranslation } from 'react-i18next'
import { chartPalette } from '../../../styles/chartPalette'
import { ChartTooltip } from './ChartTooltip'
import { translateWord } from '../../../lib/wordLookup'
import { EmptyBlock } from '../StateBlocks'

// Nominal categories (sign words) showing one magnitude (best accuracy) — a single
// hue encodes the whole series; color never re-encodes the value bar length already shows.
export function PerSignBarChart({ bestPerWord, onSelect, selectedWord }) {
  const { t } = useTranslation()
  const words = Object.keys(bestPerWord)
  if (!words.length) {
    return <EmptyBlock title={t('charts.noSignsTitle')} subtitle={t('charts.noSignsSubtitle')} />
  }

  const data = words
    .map((word) => ({ word, label: translateWord(t, word), score: Math.round(bestPerWord[word] * 100) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart
        data={data}
        margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
        onClick={(state) => {
          const word = state?.activePayload?.[0]?.payload?.word
          if (word && onSelect) onSelect(word)
        }}
      >
        <CartesianGrid vertical={false} stroke={chartPalette.grid} />
        <XAxis
          dataKey="label"
          tick={{ fill: chartPalette.inkMuted, fontSize: 11 }}
          axisLine={{ stroke: chartPalette.axis }}
          tickLine={false}
          interval={0}
          angle={-20}
          textAnchor="end"
          height={48}
        />
        <YAxis
          domain={[0, 100]}
          tickFormatter={(v) => `${v}%`}
          tick={{ fill: chartPalette.inkMuted, fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={44}
        />
        <Tooltip content={<ChartTooltip formatter={(v) => `${v}%`} />} cursor={{ fill: 'rgba(61,125,184,0.08)' }} />
        <Bar dataKey="score" name={t('charts.bestAccuracySeries')} radius={[4, 4, 0, 0]} maxBarSize={40} cursor={onSelect ? 'pointer' : 'default'}>
          {data.map((entry) => (
            <Cell key={entry.word} fill={entry.word === selectedWord ? chartPalette.secondary : chartPalette.primary} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
