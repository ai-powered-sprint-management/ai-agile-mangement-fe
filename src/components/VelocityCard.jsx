import styles from './VelocityCard.module.css'

function VelocityCard({ data }) {
  const max = Math.max(...data.map((item) => item.value))
  return <article className={styles.card}><div className={styles.heading}><div><p className={styles.kicker}>Team rhythm</p><h2>Velocity trend</h2></div><span className={styles.trend}>+12% <b>↗</b></span></div><div className={styles.chart}>{data.map((item) => <div className={styles.column} key={item.label}><div className={styles.barWrap}><div className={`${styles.bar} ${item === data[data.length - 1] ? styles.current : ''}`} style={{ height: `${(item.value / max) * 100}%` }}><span>{item.value}</span></div></div><small>{item.label}</small></div>)}</div><div className={styles.legend}><span><i className={styles.currentDot}></i> Story points delivered</span><span>Last 5 sprints</span></div></article>
}

export default VelocityCard
