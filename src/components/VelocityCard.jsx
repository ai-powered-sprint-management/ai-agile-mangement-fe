import { BarChart } from '@mui/x-charts/BarChart'
import styles from './VelocityCard.module.css'

function VelocityCard({ data }) {
  return <article className={styles.card}><div className={styles.heading}><div><p className={styles.kicker}>Team rhythm</p><h2>Velocity trend</h2></div><span className={styles.trend}>+12% <b>↗</b></span></div><BarChart className={styles.chart} height={170} margin={{ top: 15, right: 5, bottom: 28, left: 5 }} xAxis={[{ scaleType: 'band', data: data.map((item) => item.label), tickLabelStyle: { fontSize: 10, fill: '#9ba39f' } }]} yAxis={[{ tickLabelStyle: { fontSize: 10, fill: '#9ba39f' } }]} series={[{ data: data.map((item) => item.value), color: '#c9d1c9', valueFormatter: (value) => `${value} points` }]} sx={{ '& .MuiChartsAxis-line': { stroke: '#eef0ed' }, '& .MuiChartsAxis-tick': { stroke: '#eef0ed' }, '& .MuiChartsGrid-line': { stroke: '#edf0ed' }, '& .MuiBarElement-series-auto-highlight': { fill: '#d7ed8f' }, '& .MuiBarElement-root:last-of-type': { fill: '#d7ed8f' } }} /> <div className={styles.legend}><span><i className={styles.currentDot}></i> Story points delivered</span><span>Last 5 sprints</span></div></article>
}

export default VelocityCard
