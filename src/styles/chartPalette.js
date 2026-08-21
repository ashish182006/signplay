// Mirrors the --chart-*/--ink-* custom properties in theme.css as plain hex.
// Recharts renders these as raw SVG attributes, which don't reliably resolve
// CSS custom properties across browsers, so the values are duplicated here.
export const chartPalette = {
  surface: '#fbf6ec',
  grid: '#e3d9c4',
  axis: '#b9ac8e',
  inkPrimary: '#16324f',
  inkSecondary: '#3d5266',
  inkMuted: '#6b7686',
  primary: '#3d7db8',
  secondary: '#eb6834',
  tertiary: '#1baf7a',
  quaternary: '#4a3aa7',
  good: '#0ca30c',
  warning: '#b8790a',
  critical: '#d03b3b',
}
