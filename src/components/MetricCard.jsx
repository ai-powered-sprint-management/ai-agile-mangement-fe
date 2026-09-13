import Icon from './Icon'
import styles from './MetricCard.module.css'

function MetricCard({ metric }) {
  return <article className={styles.card}><div className={`${styles.icon} ${styles[metric.tone]}`}><Icon name={metric.icon} size={17} /></div><div className={styles.copy}><p>{metric.label}</p><strong>{metric.value}</strong><small>{metric.detail}</small></div></article>
}

export default MetricCard
