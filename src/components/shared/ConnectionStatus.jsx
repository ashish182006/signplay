import { useTranslation } from 'react-i18next'

/** connected: true | false | null (still checking — renders nothing to avoid a flash of red before the first health check lands). */
export function ConnectionStatus({ connected }) {
  const { t } = useTranslation()
  if (connected === null) return null

  return (
    <div className={`connection-status ${connected ? 'connected' : 'offline'}`} role="status">
      <span className="dot" aria-hidden="true" />
      <span>{connected ? t('connection.connected') : t('connection.offline')}</span>
    </div>
  )
}
