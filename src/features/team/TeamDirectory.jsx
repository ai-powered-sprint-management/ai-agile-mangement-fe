import Icon from '../../components/Icon'
import styles from './TeamDirectory.module.css'

function TeamDirectory({ teams, projectName, onMemberSelect }) {
  const memberCount = teams.reduce((total, team) => total + team.members.length, 0)

  return <section className={styles.directory}>
    <header className={styles.header}>
      <div>
        <p className={styles.kicker}>PEOPLE &amp; CAPABILITIES</p>
        <h1>Your delivery team</h1>
        <p>Meet the people supporting {projectName}.</p>
      </div>
      <div className={styles.total}><strong>{memberCount}</strong><span>team members</span></div>
    </header>
    <div className={styles.teamGrid}>
      {teams.map((team) => <article className={styles.teamCard} key={team.name}>
        <div className={styles.teamTop}>
          <div className={`${styles.teamIcon} ${styles[team.color]}`}><Icon name={team.icon} size={19} /></div>
          <div className={styles.teamHeading}>
            <div><h2>{team.name}</h2><p>{team.members.length} {team.members.length === 1 ? 'member' : 'members'}</p></div>
            <button className={styles.teamAction} type="button" aria-label={`Team information for ${team.name}`} title={`Team information for ${team.name}`} onClick={() => onMemberSelect(team.name, team.members)}><Icon name="info" size={17} /></button>
          </div>
        </div>
        <div className={styles.members}>
          {team.members.map((member) => <button className={styles.member} type="button" key={member.name} onClick={() => onMemberSelect(member.name, [member])}>
            <span className={`${styles.avatar} ${styles[team.color]}`}>{member.initials}</span>
            <span className={styles.memberCopy}><strong>{member.name}</strong><small>{member.role}</small></span>
            <span className={`${styles.availability} ${member.status === 'Available' ? styles.available : styles.busy}`}>{member.status}</span>
          </button>)}
          {team.members.length === 0 && <p className={styles.empty}>No members assigned to this team yet.</p>}
        </div>
      </article>)}
      {teams.length === 0 && <p className={styles.empty}>No teams are available for this project.</p>}
    </div>
  </section>
}

export default TeamDirectory
