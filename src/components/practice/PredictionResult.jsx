import { useTranslation } from 'react-i18next'
import { formatPercent } from '../../lib/format'
import { slugify, translateWord } from '../../lib/wordLookup'

export function PredictionResult({ result, targetWord }) {
  const { t } = useTranslation()
  if (!result) return null

  const { label, confidence, isUnknown } = result
  const isCorrect = !isUnknown && label && slugify(label) === slugify(targetWord)

  let badgeClass = 'confidence-badge'
  if (isUnknown) badgeClass += ' low'
  else if (!isCorrect) badgeClass += ' wrong'

  return (
    <div className="prediction-result" role="status" aria-live="polite">
      <span className={`prediction-word${isUnknown ? ' unknown' : ''}`}>
        {isUnknown ? t('practice.unknownSign') : translateWord(t, label)}
      </span>
      <span className={badgeClass}>{t('practice.confidenceSuffix', { percent: formatPercent(confidence) })}</span>
      {!isUnknown && (
        <span style={{ color: isCorrect ? 'var(--status-good)' : 'var(--status-critical)', fontWeight: 700, fontSize: '0.85rem' }}>
          {isCorrect ? t('practice.matchesWord') : t('practice.practicingWord', { word: translateWord(t, targetWord) })}
        </span>
      )}
    </div>
  )
}
