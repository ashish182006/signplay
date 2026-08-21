import { Trans } from 'react-i18next'

export function DemoModeBanner() {
  return (
    <div className="demo-banner" role="status">
      <span className="dot" aria-hidden="true" />
      <Trans i18nKey="demoBanner" values={{ path: '/model/model.json', readmePath: 'public/model/README.md' }} />
    </div>
  )
}
