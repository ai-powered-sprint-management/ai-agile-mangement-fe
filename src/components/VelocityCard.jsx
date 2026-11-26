import styles from './VelocityCard.module.css'

function VelocityCard({ data, trend = 0 }) {
  const max = Math.max(...data.map((item) => item.value), 1)
  const trendLabel = `${trend > 0 ? '+' : ''}${trend}%`
  return <article className={styles.card}>
    <div className={styles.heading}>
      <div><p className={styles.kicker}>Team rhythm</p><h2>Velocity trend</h2></div>
      <span className={styles.trend}>{trendLabel} <b aria-hidden="true">{trend >= 0 ? '↗' : '↘'}</b></span>
    </div>
    {data.length > 0
      ? <div className={styles.chart} role="img" aria-label={`Story points delivered across ${data.length} recent sprints`}>
        {data.map((item, index) => <div className={styles.column} key={item.label}>
          <div className={styles.barWrap}>
            <div
              className={`${styles.bar} ${index === data.length - 1 ? styles.current : ''}`}
              style={{ height: `${Math.max((item.value / max) * 100, 2)}%` }}
              title={`${item.value} story points`}
            ><span>{item.value}</span></div>
          </div>
          <small>{item.label}</small>
        </div>)}
      </div>
      : <p className={styles.empty}>No sprint delivery history is available yet.</p>}
    <div className={styles.legend}><span><i className={styles.currentDot}></i> Story points delivered</span><span>Last {data.length} sprints</span></div>
  </article>
}

export default VelocityCard
