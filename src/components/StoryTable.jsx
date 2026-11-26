import styles from './StoryTable.module.css'

const priorityClass = { High: styles.high, Medium: styles.medium, Low: styles.low }
const statusClass = { 'In progress': styles.progress, 'In review': styles.review, 'To do': styles.todo, Done: styles.done }

function StoryTable({ stories, onStorySelect }) {
  return <div className={styles.tableWrap}><table><thead><tr><th>Story</th><th>Priority</th><th>Effort</th><th>Status</th><th>AI signal</th><th>Owner</th>{onStorySelect && <th>Action</th>}</tr></thead><tbody>{stories.map((story) => <tr key={story.id}><td><strong>{story.title}</strong><small>{story.id} · {story.type}</small></td><td><span className={`${styles.priority} ${priorityClass[story.priority]}`}>{story.priority}</span></td><td><b className={styles.points}>{story.points}</b><span className={styles.pts}> pts</span></td><td><span className={`${styles.status} ${statusClass[story.status]}`}><i></i>{story.status}</span></td><td><span className={styles.aiSignal}>✦ {story.ai}</span></td><td><span className={styles.owner}>{story.owner}</span></td>{onStorySelect && <td><button className={styles.editButton} type="button" onClick={() => onStorySelect(story)} aria-label={`Edit ${story.id}`}>Edit</button></td>}</tr>)}</tbody></table>{stories.length === 0 && <p className={styles.empty}>No stories match your search.</p>}</div>
}

export default StoryTable
