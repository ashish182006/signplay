import { useTranslation } from 'react-i18next'
import { useTtsEnabled } from '../../hooks/useTtsEnabled'
import { stopWordAudio } from '../../lib/audio'

/** Global 🔊/🔇 toggle for word-audio auto-play, persisted in localStorage — see useTtsEnabled. */
export function TtsToggle() {
  const { t } = useTranslation()
  const [enabled, toggle] = useTtsEnabled()

  function handleClick() {
    if (enabled) stopWordAudio() // muting mid-playback shouldn't leave a clip running
    toggle()
  }

  return (
    <button
      type="button"
      className={`tts-toggle${enabled ? '' : ' muted'}`}
      onClick={handleClick}
      aria-pressed={enabled}
      aria-label={t('tts.toggleAria')}
      title={t('tts.toggleAria')}
    >
      <span aria-hidden="true">{enabled ? '🔊' : '🔇'}</span>
    </button>
  )
}
