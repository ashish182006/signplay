import { useTranslation } from 'react-i18next'

export function Loading({ label }) {
  const { t } = useTranslation()
  return (
    <div className="state-block" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>{label ?? t('common.loading')}</p>
    </div>
  )
}

export function ErrorBlock({ error, onRetry }) {
  const { t } = useTranslation()
  return (
    <div className="state-block error" role="alert">
      <p className="state-title">{t('common.somethingWrong')}</p>
      <p>{error?.message || t('common.unexpectedError')}</p>
      {onRetry && (
        <button className="btn-primary" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  )
}

export function EmptyBlock({ title, subtitle }) {
  const { t } = useTranslation()
  return (
    <div className="state-block">
      <p className="state-title">{title ?? t('common.nothingHere')}</p>
      {subtitle && <p>{subtitle}</p>}
    </div>
  )
}
