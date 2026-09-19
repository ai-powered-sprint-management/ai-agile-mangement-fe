import { BarChart } from '@mui/x-charts/BarChart'
import styles from './VelocityCard.module.css'

function VelocityCard({ data }) {
  return <article className={styles.card}><div className={styles.heading}><div><p className={styles.kicker}>Team rhythm</p><h2>Velocity trend</h2></div><span className={styles.trend}>+12% <b>↗</b></span></div><BarChart className={styles.chart} height={170} margin={{ top: 15, right: 5, bottom: 28, left: 5 }} xAxis={[{ scaleType: 'band', data: data.map((item) => item.label), tickLabelStyle: { fontSize: 10, fill: '#71807b' } }]} yAxis={[{ tickLabelStyle: { fontSize: 10, fill: '#71807b' } }]} series={[{ data: data.map((item) => item.value), colorMap: { type: 'ordinal', colors: ['#9ed8c2', '#9fc9ed', '#efb28e', '#b9b2e8', '#d7ed8f'] }, valueFormatter: (value) => `${value} points` }]} sx={{ '& .MuiChartsAxis-line': { stroke: '#dce7e0' }, '& .MuiChartsAxis-tick': { stroke: '#dce7e0' }, '& .MuiChartsGrid-line': { stroke: '#e4eee8', strokeDasharray: '3 4' }, '& .MuiBarElement-root': { rx: 4 }, '& .MuiBarElement-root:last-of-type': { filter: 'drop-shadow(0 3px 4px rgba(118, 151, 76, .25))' } }} /> <div className={styles.legend}><span><i className={styles.currentDot}></i> Story points delivered</span><span>Last 5 sprints</span></div></article>
}

export default VelocityCard
