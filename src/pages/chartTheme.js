// Shared chart styling. Colours use CSS variables so charts follow light/dark mode.
export const CHART_COLORS = ['#1f8f87', '#2a4f8f', '#4fb3c8', '#e0a03a', '#7a64c8', '#d46a6a', '#5aa36a', '#8f9bb3', '#c77dba', '#3d6e70'];

export const STATUS_COLORS = {
  Submitted: '#8f9bb3',
  'Under Review': '#e0a03a',
  'In Progress': '#2a7fd4',
  Resolved: '#2e9e6a',
  Rejected: '#d46a6a',
};

export const tooltipStyle = {
  contentStyle: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    boxShadow: 'var(--shadow-md)',
    color: 'var(--text)',
    fontSize: 13,
  },
  labelStyle: { color: 'var(--text)', fontWeight: 600 },
  itemStyle: { color: 'var(--text-2)' },
};

export const axisTick = { fontSize: 12, fill: 'var(--text-2)' };
