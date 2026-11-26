import { useState } from 'react'
import Icon from './Icon'
import ActionDialog from './ActionDialog'
import styles from './SummaryCard.module.css'

function SummaryCard({ summary, sprint }) {
  const [isOpen, setIsOpen] = useState(false)
  const remainingPoints = Math.max(sprint.planned - sprint.completed, 0)

  return <>
    <article className={styles.card}>
      <div className={styles.heading}><div className={styles.aiIcon}><Icon name="sparkles" size={15} /></div><span>AI SPRINT SUMMARY</span></div>
      <h2>{summary.title}</h2>
      <p>{summary.body}</p>
      <div className={styles.signals}>{summary.signals.map((signal) => <div key={signal.label}><small>{signal.label}</small><strong>{signal.value}</strong></div>)}</div>
      <button type="button" className={styles.link} onClick={() => setIsOpen(true)}>Read full summary <span>→</span></button>
    </article>
    {isOpen && <ActionDialog title="Full sprint summary" description={summary.title} onClose={() => setIsOpen(false)}>
      <div className={styles.fullSummary}>
        <p>{summary.body}</p>
        <div className={styles.fullSignals}>
          {summary.signals.map((signal) => <div key={signal.label}><small>{signal.label}</small><strong>{signal.value}</strong></div>)}
        </div>
        <section className={styles.delivery}>
          <h3>Delivery snapshot</h3>
          <p>{sprint.completed} of {sprint.planned} planned points delivered, with {remainingPoints} points remaining.</p>
          <p>{sprint.planned} of {sprint.capacity} team capacity points are planned for this sprint.</p>
        </section>
      </div>
    </ActionDialog>}
  </>
}

export default SummaryCard
