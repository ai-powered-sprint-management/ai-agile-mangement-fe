import Icon from '../../components/Icon'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import styles from './TeamDirectory.module.css'

function TeamDirectory({ teams, onMemberSelect }) {
  const memberCount = teams.reduce((total, team) => total + team.members.length, 0)

  return <section className={styles.directory}>
    <div className={styles.header}><div><p className={styles.kicker}>PEOPLE &amp; CAPABILITIES</p><h2>Your delivery team</h2><p>Meet the people turning the Northstar platform roadmap into reality.</p></div><div className={styles.total}><strong>{memberCount}</strong><span>team members</span></div></div>
    <div className={styles.teamGrid}>{teams.map((team) => <article className={styles.teamCard} key={team.name}><div className={`${styles.teamIcon} ${styles[team.color]}`}><Icon name={team.icon} size={19} /></div><div className={styles.teamHeading}><div><h3>{team.name}</h3><p>{team.members.length} members</p></div><IconButton aria-label={`Open ${team.name}`} onClick={() => onMemberSelect(team.name, team.members)}><Icon name="more-horizontal" size={18} /></IconButton></div><div className={styles.members}>{team.members.map((member) => <Button className={styles.member} variant="text" disableRipple type="button" key={member.name} onClick={() => onMemberSelect(member.name, [member])}><span className={`${styles.avatar} ${styles[team.color]}`}>{member.initials}</span><span className={styles.memberCopy}><strong>{member.name}</strong><small>{member.role}</small></span><span className={`${styles.availability} ${member.status === 'Available' ? styles.available : styles.busy}`}>{member.status}</span></Button>)}</div></article>)}</div>
  </section>
}

export default TeamDirectory
