import { useEffect, useState } from 'react'
import { useTranslation, Trans } from 'react-i18next'
import { SkeletonPlayback } from './SkeletonPlayback'
import { useReferenceSequence } from '../../hooks/useReferenceSequence'
import { translateWord } from '../../lib/wordLookup'

/**
 * The Learn view's reference — fully offline. Plays a locally-bundled clip
 * (public/clips/<slug>.mp4) with no network call; if the file is missing or
 * fails to load, falls back to a skeleton-animation of the word's reference
 * landmark trajectory (public/references/<slug>.json) instead of a broken
 * player. Never embeds/fetches anything remote.
 */
export function ReferenceClip({ word, clip, motionDesc }) {
  const { t } = useTranslation()
  const [videoFailed, setVideoFailed] = useState(false)
  const { sequence: skeletonSequence } = useReferenceSequence(word)

  // A new word might have a perfectly good clip — don't carry over a
  // previous word's load failure.
  useEffect(() => {
    setVideoFailed(false)
  }, [clip])

  const showVideo = clip && !videoFailed
  const showSkeletonFallback = !showVideo && skeletonSequence?.length
  const showEmptyState = !showVideo && !showSkeletonFallback
  const translatedWord = translateWord(t, word)

  return (
    <div>
      <div className="video-frame portrait">
        {showVideo && (
          <video
            key={clip}
            src={clip}
            loop
            muted
            autoPlay
            playsInline
            onError={() => setVideoFailed(true)}
            aria-label={t('practice.referenceAria', { word: translatedWord })}
          />
        )}
        {showSkeletonFallback && <SkeletonPlayback sequence={skeletonSequence} />}
        {showEmptyState && (
          <div className="video-placeholder">
            <strong>{t('practice.noReferenceYet')}</strong>
            <span>
              <Trans
                i18nKey="practice.noReferenceHelp"
                values={{ word: translatedWord, clip: clip || t('practice.clipPlaceholder') }}
                components={{ code: <code /> }}
              />
            </span>
          </div>
        )}
      </div>
      {motionDesc && <p className="motion-desc">{motionDesc}</p>}
    </div>
  )
}
