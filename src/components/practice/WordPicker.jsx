import { useTranslation } from 'react-i18next'
import { translateWord } from '../../lib/wordLookup'

export function WordPicker({ words, selectedWord, onSelect, bestPerWord }) {
  const { t } = useTranslation()
  return (
    <div className="word-picker" role="tablist" aria-label={t('practice.wordPickerAria')}>
      {words.map((entry) => {
        const isActive = entry.word === selectedWord
        const best = bestPerWord?.[entry.word]
        return (
          <button
            key={entry.word}
            role="tab"
            aria-selected={isActive}
            className={`word-chip${isActive ? ' active' : ''}`}
            onClick={() => onSelect(entry.word)}
          >
            {translateWord(t, entry.word)}
            {best != null && ` · ${Math.round(best * 100)}%`}
          </button>
        )
      })}
    </div>
  )
}
