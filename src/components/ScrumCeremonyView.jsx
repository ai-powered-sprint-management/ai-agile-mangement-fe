import { useEffect, useState } from 'react'
import { getSprint } from '../data/api'
import styles from './ScrumCeremonyView.module.css'

function ScrumCeremonyView({ activeItem }) {
  const [sprint, setSprint] = useState(null)
  useEffect(() => { getSprint().then(setSprint).catch(() => setSprint(null)) }, [])
  const impediments = sprint?.impediments || []
  const content = activeItem === 'Review'
    ? { label: 'Sprint review', title: sprint?.goal || 'Review the sprint increment', text: sprint?.review_notes || 'Record stakeholder feedback, accepted work, and follow-up backlog items.' }
    : activeItem === 'Retrospective'
      ? { label: 'Retrospective', title: 'Inspect and adapt', text: sprint?.retrospective_notes || 'Capture what helped delivery, what slowed the team, and one experiment for the next sprint.' }
      : { label: 'Impediments', title: `${impediments.filter((item) => !item.resolved).length} open impediments`, text: impediments.length ? impediments.map((item) => `${item.title}: ${item.description}`).join(' | ') : 'No impediments have been recorded for this sprint.' }
  return <div className={styles.page}><p className={styles.eyebrow}>{content.label}</p><h1>{content.title}</h1><p className={styles.copy}>{content.text}</p><div className={styles.meta}><span>{sprint?.name || 'Current sprint'}</span><span>{sprint?.capacity_points || 0} point capacity</span></div>{activeItem === 'Impediments' && impediments.map((item) => <div className={styles.item} key={item.id}><strong>{item.title}</strong><span>{item.resolved ? 'Resolved' : 'Open'}</span><p>{item.description}</p></div>)}</div>
}

export default ScrumCeremonyView