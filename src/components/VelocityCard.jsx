import { BarChart } from '@mui/x-charts/BarChart'
import styles from './VelocityCard.module.css'

function VelocityCard({ data, loading = false }) {
  const firstValue = data[0]?.value || 0
  const latestValue = data[data.length - 1]?.value || 0
  const change = firstValue ? Math.round((latestValue - firstValue) / firstValue * 100) : 0
  const trendLabel = `${change > 0 ? '+' : ''}${change}%`
  return <article className={styles.card}><div className={styles.heading}><div><p className={styles.kicker}>Team rhythm</p><h2>Velocity trend</h2></div><span className={styles.trend}>{loading ? 'Loading…' : trendLabel} <b>{change >= 0 ? '↗' : '↘'}</b></span></div>{!loading && data.length === 0 ? <p>No sprint delivery history is available.</p> : <BarChart
    className={styles.chart}
    height={170}
    margin={{ top: 15, right: 5, bottom: 28, left: 5 }}
    xAxis={[{ scaleType: 'band', data: data.map((item) => item.label), tickLabelStyle: { fontSize: 10, fill: '#71807b' } }]}
    yAxis={[{ tickLabelStyle: { fontSize: 10, fill: '#71807b' } }]}
    axisHighlight={{ x: 'none', y: 'none' }}
    series={[{ data: data.map((item) => item.value), colorMap: { type: 'ordinal', colors: ['#9ed8c2', '#9fc9ed', '#efb28e', '#b9b2e8', '#d7ed8f'] }, valueFormatter: (value) => `${value} points` }]}
    slotProps={{
      tooltip: {
        sx: {
          '& .MuiChartsTooltip-paper': {
            backgroundColor: '#182522',
            border: '1px solid rgba(168, 227, 212, .24)',
            borderRadius: '8px',
            boxShadow: '0 10px 24px rgba(24, 32, 31, .2)',
            maxWidth: 'min(220px, calc(100vw - 24px))',
            padding: '4px 6px',
            width: 'max-content',
          },
          '& .MuiChartsTooltip-table': { width: 'max-content' },
          '& .MuiChartsTooltip-table caption': {
            borderBottomColor: 'rgba(168, 227, 212, .18)',
            color: '#aebbb5',
            fontFamily: 'var(--body)',
            fontSize: '10px',
            fontWeight: 700,
            padding: '5px 7px',
          },
          '& .MuiChartsTooltip-cell': {
            color: '#eff5f1',
            fontFamily: 'var(--body)',
            fontSize: '11px',
            lineHeight: 1.2,
            padding: '5px 7px',
          },
          '& .MuiChartsTooltip-valueCell, & .MuiChartsTooltip-axisValueCell': {
            color: '#fff',
            fontWeight: 700,
            textAlign: 'right',
          },
        },
      },
    }}
    sx={{ '& .MuiChartsAxis-line': { stroke: '#dce7e0' }, '& .MuiChartsAxis-tick': { stroke: '#dce7e0' }, '& .MuiChartsGrid-line': { stroke: '#e4eee8', strokeDasharray: '3 4' }, '& .MuiBarElement-root': { rx: 4 }, '& .MuiBarElement-root:last-of-type': { filter: 'drop-shadow(0 3px 4px rgba(118, 151, 76, .25))' } }}
  />} <div className={styles.legend}><span><i className={styles.currentDot}></i> Story points delivered</span><span>Last {data.length || 5} sprints</span></div></article>
}

export default VelocityCard
