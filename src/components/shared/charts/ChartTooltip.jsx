const tooltipStyle = {
  background: '#ffffff',
  border: '1px solid rgba(22, 50, 79, 0.14)',
  borderRadius: 10,
  padding: '8px 12px',
  boxShadow: '0 4px 16px rgba(22, 50, 79, 0.14)',
  fontSize: 13,
}

export function ChartTooltip({ active, payload, label, formatter, labelFormatter }) {
  if (!active || !payload?.length) return null
  return (
    <div style={tooltipStyle}>
      {label != null && (
        <div style={{ fontWeight: 700, color: '#16324f', marginBottom: 4 }}>
          {labelFormatter ? labelFormatter(label, payload) : label}
        </div>
      )}
      {payload.map((entry) => (
        <div key={entry.dataKey} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#3d5266' }}>
          <span
            aria-hidden="true"
            style={{ width: 8, height: 8, borderRadius: 999, background: entry.color, display: 'inline-block' }}
          />
          <span>{entry.name}:</span>
          <strong style={{ color: '#16324f' }}>{formatter ? formatter(entry.value, entry.name) : entry.value}</strong>
        </div>
      ))}
    </div>
  )
}
