import Icon from './Icon'
import styles from './SummaryCard.module.css'

function SummaryCard({ summary, onClick }) {
  return <article className={styles.card}><div className={styles.heading}><div className={styles.aiIcon}><Icon name="sparkles" size={15} /></div><span>SPRINT SUMMARY</span></div><h2>{summary.title}</h2><p>{summary.body}</p><div className={styles.signals}>{summary.signals.map((signal) => <div key={signal.label}><small>{signal.label}</small><strong>{signal.value}</strong></div>)}</div><button type="button" className={styles.link} onClick={onClick}>View reports <span>→</span></button></article>
}

export default SummaryCard
