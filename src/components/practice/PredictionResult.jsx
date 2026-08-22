import { useTranslation } from 'react-i18next'
import { formatPercent } from '../../lib/format'
import { slugify, translateWord } from '../../lib/wordLookup'
import { playWordAudio } from '../../lib/audio'

export function PredictionResult({ result, targetWord }) {
  const { t, i18n } = useTranslation()
  if (!result) return null

  const { label, confidence, isUnknown } = result
  const isCorrect = !isUnknown && label && slugify(label) === slugify(targetWord)

  let badgeClass = 'confidence-badge'
  if (isUnknown) badgeClass += ' low'
  else if (!isCorrect) badgeClass += ' wrong'

  return (
    <div className="prediction-result" role="status" aria-live="polite">
      {isUnknown ? (
        <span className="prediction-word unknown">{t('practice.unknownSign')}</span>
      ) : (
        <button
          type="button"
          className="prediction-word replayable"
          onClick={() => playWordAudio(label, i18n.language)}
          aria-label={t('practice.replayAudioAria', { word: translateWord(t, label) })}
          title={t('practice.replayAudioAria', { word: translateWord(t, label) })}
        >
          {translateWord(t, label)}
          <span aria-hidden="true" className="replay-icon">🔊</span>
        </button>
      )}
      <span className={badgeClass}>{t('practice.confidenceSuffix', { percent: formatPercent(confidence) })}</span>
      {!isUnknown && (
        <span style={{ color: isCorrect ? 'var(--status-good)' : 'var(--status-critical)', fontWeight: 700, fontSize: '0.85rem' }}>
          {isCorrect ? t('practice.matchesWord') : t('practice.practicingWord', { word: translateWord(t, targetWord) })}
        </span>
      )}
    </div>
  )
}
