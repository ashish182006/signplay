import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WORDS } from '../config/words'
import { WordPicker } from '../components/practice/WordPicker'
import { ReferenceClip } from '../components/practice/ReferenceClip'
import { CameraSkeletonView } from '../components/practice/CameraSkeletonView'
import { PredictionResult } from '../components/practice/PredictionResult'
import { CoachingMeters } from '../components/practice/CoachingMeters'
import { ConnectionStatus } from '../components/shared/ConnectionStatus'
import { Loading } from '../components/shared/StateBlocks'
import { BadgeUnlockToastStack } from '../components/achievements/BadgeUnlockToast'
import { useBackend } from '../context/BackendContext'
import { useAttempts } from '../hooks/useAttempts'
import { useReferenceSequence } from '../hooks/useReferenceSequence'
import { normalizeTrimmedSequence, resample, hasPlausibleSign, DEFAULT_TIMESTEPS } from '../lib/preprocess'
import { recognizeSequence, BackendUnreachableError } from '../lib/api'
import { computeCoachingSignals } from '../lib/coachingSignals'
import { slugify, translateWord } from '../lib/wordLookup'
import { computeBadges } from '../lib/achievements'
import { deriveProgress } from '../lib/progress'
import { playWordAudio } from '../lib/audio'
import { useTtsEnabled } from '../hooks/useTtsEnabled'

export default function LearnPracticePage() {
  const { t, i18n } = useTranslation()
  const [selectedWord, setSelectedWord] = useState(WORDS[0]?.word ?? '')
  const { connected, reportOutcome } = useBackend()
  const { progress, addAttempt } = useAttempts()
  const [ttsEnabled] = useTtsEnabled()
  const { sequence: referenceSequence } = useReferenceSequence(selectedWord)

  const [status, setStatus] = useState('idle') // idle | predicting | done | error
  const [prediction, setPrediction] = useState(null)
  const [coaching, setCoaching] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)
  const [newBadges, setNewBadges] = useState([])

  const wordEntry = useMemo(() => WORDS.find((w) => w.word === selectedWord) ?? WORDS[0], [selectedWord])

  function handleSelectWord(word) {
    setSelectedWord(word)
    setStatus('idle')
    setPrediction(null)
    setCoaching(null)
    setErrorMsg(null)
  }

  async function handleRecordingComplete(rawFrames) {
    setStatus('predicting')
    setErrorMsg(null)
    setPrediction(null)
    setCoaching(null)
    try {
      const normalized = normalizeTrimmedSequence(rawFrames)
      const sequence = resample(normalized, DEFAULT_TIMESTEPS)

      if (!hasPlausibleSign(sequence)) {
        const err = new Error('No sign detected — try again.')
        err.i18nKey = 'errors.noSignDetected'
        throw err
      }

      const result = await recognizeSequence(sequence)
      reportOutcome(true)
      // Speak the detected word — but never on "unknown"/below-threshold
      // results (recognizeSequence() already sets isUnknown for those), and
      // only if the learner hasn't muted word audio.
      if (!result.isUnknown && ttsEnabled) {
        playWordAudio(result.label, i18n.language)
      }
      const coachingResult = computeCoachingSignals(sequence, referenceSequence, result.confidence)

      setPrediction(result)
      setCoaching(coachingResult)

      const achievedBefore = new Set(computeBadges(progress, WORDS.length).filter((b) => b.achieved).map((b) => b.id))
      const updatedAttempts = addAttempt({
        word: selectedWord,
        predictedLabel: result.label,
        confidence: result.confidence,
        isCorrect: !result.isUnknown && slugify(result.label) === slugify(selectedWord),
        signals: coachingResult.signals,
      })
      const badgesAfter = computeBadges(deriveProgress(updatedAttempts), WORDS.length)
      const justUnlocked = badgesAfter.filter((b) => b.achieved && !achievedBefore.has(b.id))
      if (justUnlocked.length) setNewBadges((prev) => [...prev, ...justUnlocked])

      setStatus('done')
    } catch (err) {
      if (err instanceof BackendUnreachableError) reportOutcome(false)
      setErrorMsg(err.i18nKey ? t(err.i18nKey) : err.message)
      setStatus('error')
    }
  }

  function dismissBadge(id) {
    setNewBadges((prev) => prev.filter((b) => b.id !== id))
  }

  return (
    <>
      <BadgeUnlockToastStack badges={newBadges} onDismiss={dismissBadge} />

      <ConnectionStatus connected={connected} />

      <WordPicker words={WORDS} selectedWord={selectedWord} onSelect={handleSelectWord} bestPerWord={progress.bestPerWord} />

      <div className="practice-grid">
        <div className="card">
          <h3 style={{ marginBottom: 10 }}>{t('practice.referenceHeading', { word: translateWord(t, wordEntry.word) })}</h3>
          <ReferenceClip word={wordEntry.word} clip={wordEntry.clip} motionDesc={wordEntry.motionDesc} />
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 10 }}>{t('practice.yourCamera')}</h3>
          <CameraSkeletonView
            onRecordingComplete={handleRecordingComplete}
            disabled={status === 'predicting'}
          />

          {status === 'predicting' && <Loading label={t('practice.predicting')} />}
          {status === 'error' && (
            <p style={{ color: 'var(--status-critical)', marginTop: 12, fontWeight: 600 }}>{errorMsg}</p>
          )}
          {status === 'done' && (
            <>
              <PredictionResult result={prediction} targetWord={selectedWord} />
              <CoachingMeters coaching={coaching} />
            </>
          )}
        </div>
      </div>
    </>
  )
}
