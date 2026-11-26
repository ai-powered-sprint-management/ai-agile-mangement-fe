import styles from './StoryTable.module.css'

const priorityClass = { High: styles.high, Medium: styles.medium, Low: styles.low }
const statusClass = { 'In progress': styles.progress, 'In review': styles.review, 'To do': styles.todo, Done: styles.done }

function StoryTable({ stories, members = [], onAssigneeChange, onStatusChange, savingStoryId, onStorySelect }) {
  return <div className={styles.tableWrap}><table><thead><tr><th>Story</th><th>Priority</th><th>Effort</th><th>Status</th><th>AI signal</th><th>Owner</th>{onStorySelect && <th>Action</th>}</tr></thead><tbody>{stories.map((story) => {
    const ownerName = story.ownerName || story.assignee?.name || members.find((member) => member.initials === story.owner)?.name
    return <tr key={story.id}><td><strong>{story.title}</strong><small>{story.id} · {story.type}</small></td><td><span className={`${styles.priority} ${priorityClass[story.priority]}`}>{story.priority}</span></td><td><b className={styles.points}>{story.points}</b><span className={styles.pts}> pts</span></td><td>{onStatusChange ? <select className={styles.statusSelect} value={story.status} onChange={(event) => onStatusChange(story.storyId, event.target.value)} disabled={savingStoryId === story.storyId} aria-label={`Change status for ${story.title}`}><option>To do</option><option>In progress</option><option>In review</option><option>Done</option></select> : <span className={`${styles.status} ${statusClass[story.status]}`}><i></i>{story.status}</span>}</td><td><span className={styles.aiSignal}>✦ {story.ai}</span></td><td>{onAssigneeChange ? <select className={styles.assigneeSelect} value={story.assigned_member_id || ''} onChange={(event) => onAssigneeChange(story.storyId, event.target.value || null)} disabled={savingStoryId === story.storyId || (!members.length && !story.assigned_member_id)} aria-label={`Assign ${story.title} to a project resource`}><option value="">Unassigned{story.owner ? ` (${story.owner})` : ''}</option>{members.map((member) => <option value={member.id} key={member.id}>{member.name} · {member.role}</option>)}</select> : <span className={styles.owner} title={ownerName || story.owner} aria-label={`Owner: ${ownerName || story.owner}`}>{story.owner}</span>}</td>{onStorySelect && <td><button className={styles.editButton} type="button" onClick={() => onStorySelect(story)} aria-label={`Edit ${story.id}`}>Edit</button></td>}</tr>
  })}</tbody></table>{stories.length === 0 && <p className={styles.empty}>No stories match your search.</p>}</div>
}

export default StoryTable
