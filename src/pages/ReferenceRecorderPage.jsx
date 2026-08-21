import { useState } from 'react'
import { useTranslation, Trans } from 'react-i18next'
import { WORDS } from '../config/words'
import { CameraSkeletonView } from '../components/practice/CameraSkeletonView'
import { SkeletonPlayback } from '../components/practice/SkeletonPlayback'
import { processSequence } from '../lib/preprocess'
import { slugify, translateWord } from '../lib/wordLookup'

/**
 * Authoring tool, not part of the learner-facing app (no tab-bar link —
 * reached directly at /reference-recorder). Records your own cleanest take
 * of a sign using the exact same camera + MediaPipe + preprocessing
 * pipeline the practice flow uses, so the exported file is guaranteed to be
 * in the right (30, 146) format by construction. Save the download as
 * public/references/<slug>.json.
 */
export default function ReferenceRecorderPage() {
  const { t } = useTranslation()
  const [word, setWord] = useState(WORDS[0]?.word ?? '')
  const [sequence, setSequence] = useState(null)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)

  const slug = slugify(word)
  const json = sequence ? JSON.stringify(sequence.map((row) => Array.from(row))) : ''

  function handleWordChange(nextWord) {
    setWord(nextWord)
    setSequence(null)
    setError(null)
  }

  function handleRecordingComplete(rawFrames) {
    setError(null)
    setSequence(null)
    try {
      setSequence(processSequence(rawFrames))
    } catch (err) {
      setError(err.i18nKey ? t(err.i18nKey) : err.message)
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(json).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function handleDownload() {
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${slug}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ marginBottom: 8 }}>{t('recorder.title')}</h2>
        <p style={{ color: 'var(--ink-secondary)' }}>
          <Trans i18nKey="recorder.intro" values={{ path: `public/references/${slug}.json` }} components={{ code: <code /> }} />
        </p>
      </div>

      <label className="field-label" htmlFor="reference-word-select" style={{ display: 'block', marginBottom: 6, fontWeight: 700 }}>
        {t('recorder.wordLabel')}
      </label>
      <select
        id="reference-word-select"
        className="select"
        value={word}
        onChange={(e) => handleWordChange(e.target.value)}
        style={{ marginBottom: 16 }}
      >
        {WORDS.map((w) => (
          <option key={w.word} value={w.word}>
            {translateWord(t, w.word)}
          </option>
        ))}
      </select>

      <div className="practice-grid">
        <div className="card">
          <h3 style={{ marginBottom: 10 }}>{t('recorder.record')}</h3>
          <CameraSkeletonView onRecordingComplete={handleRecordingComplete} />
          {error && <p style={{ color: 'var(--status-critical)', marginTop: 10, fontWeight: 600 }}>{error}</p>}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 10 }}>{t('recorder.previewExport')}</h3>
          <div className="video-frame">
            {sequence ? (
              <SkeletonPlayback sequence={sequence} />
            ) : (
              <div className="video-placeholder">
                <span>{t('recorder.recordPrompt')}</span>
              </div>
            )}
          </div>
          <div className="record-controls">
            <button className="btn-primary" onClick={handleDownload} disabled={!sequence}>
              {t('recorder.download', { filename: `${slug}.json` })}
            </button>
            <button className="btn-secondary" onClick={handleCopy} disabled={!sequence}>
              {copied ? t('recorder.copied') : t('recorder.copy')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
