import { useTranslation } from 'react-i18next'

const METERS = [
  { key: 'position', labelKey: 'coaching.meters.position' },
  { key: 'speed', labelKey: 'coaching.meters.speed' },
  { key: 'orientation', labelKey: 'coaching.meters.orientation' },
  { key: 'accuracy', labelKey: 'coaching.meters.accuracy' },
]

const FOCUS_LABEL_KEYS = {
  position: 'coaching.meters.position',
  speed: 'coaching.meters.speed',
  orientation: 'coaching.meters.orientation',
  shape: 'coaching.meters.shape',
}

/** { tipKey, tipParams? } -> the fully translated, interpolated tip string, or null. `phaseKey` params (start/middle/end) get resolved through their own coaching.phase.* key first. */
function resolveTip(t, tip) {
  if (!tip?.tipKey) return null
  const params = tip.tipParams?.phaseKey ? { phase: t(`coaching.phase.${tip.tipParams.phaseKey}`) } : tip.tipParams
  return t(tip.tipKey, params)
}

/**
 * coaching: the result of coachingSignals.computeCoachingSignals() —
 * { mode, signals: {position,speed,orientation,accuracy},
 *   tips: {position,speed,orientation,shape} (each {tipKey,tipParams?}), focus }.
 */
export function CoachingMeters({ coaching }) {
  const { t } = useTranslation()
  if (!coaching) return null
  const { mode, signals, tips, focus } = coaching

  return (
    <div>
      {mode === 'heuristic' && <p className="coaching-mode-note">{t('coaching.heuristicNote')}</p>}

      <div className="meters-grid">
        {METERS.map(({ key, labelKey }) => {
          const value = Math.round((signals[key] ?? 0) * 100)
          const label = t(labelKey)
          const tip = key === 'accuracy' ? null : resolveTip(t, tips?.[key])
          return (
            <div className="meter" key={key}>
              <div className="meter-label">
                <span>{label}</span>
                <span>{value}%</span>
              </div>
              <div className="meter-track">
                <div
                  className="meter-fill"
                  style={{ width: `${value}%` }}
                  role="progressbar"
                  aria-label={label}
                  aria-valuenow={value}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
              {tip && <p className="meter-tip">{tip}</p>}
            </div>
          )
        })}
      </div>

      {tips?.shape && (
        <div className="meter shape-tip-row">
          <div className="meter-label">
            <span>{t('coaching.meters.shape')}</span>
          </div>
          <p className="meter-tip">{resolveTip(t, tips.shape)}</p>
        </div>
      )}

      {focus && (
        <div className="focus-callout">
          <span className="focus-callout-badge">{t('coaching.focusNext')}</span>
          <div>
            <strong>{t(FOCUS_LABEL_KEYS[focus.key] ?? focus.key)}</strong>
            <p>{resolveTip(t, focus)}</p>
          </div>
        </div>
      )}
    </div>
  )
}
