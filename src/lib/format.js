export function formatPercent(unitScore, digits = 0) {
  if (unitScore == null || Number.isNaN(unitScore)) return '—'
  return `${(unitScore * 100).toFixed(digits)}%`
}

// `locale`: pass i18n.language (from useTranslation()) so dates render in
// whichever language the learner picked, not just their OS/browser locale —
// falls back to the browser default when omitted.
export function formatDate(date, locale) {
  if (!date) return '—'
  return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' })
}

export function formatDateTime(date, locale) {
  if (!date) return '—'
  return date.toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function titleCase(word) {
  if (!word) return ''
  return word.replace(/[_-]+/g, ' ').replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1))
}
