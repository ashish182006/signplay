export function ChartCard({ title, caption, children, actions }) {
  return (
    <div className="card chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <h3>{title}</h3>
          {caption && <p className="chart-caption">{caption}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  )
}
