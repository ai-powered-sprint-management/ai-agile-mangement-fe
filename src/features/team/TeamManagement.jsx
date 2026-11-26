import { useMemo, useState } from 'react'
import Button from '@mui/material/Button'
import Icon from '../../components/Icon'
import ActionDialog from '../../components/ActionDialog'
import { assignTeamMember, createTeamMember, deleteTeamMember } from '../../data/api'
import styles from './TeamManagement.module.css'

function TeamManagement({ profile, projects, teams, onRefresh }) {
  const [assignments, setAssignments] = useState({})
  const [busyMember, setBusyMember] = useState(null)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [addError, setAddError] = useState('')
  const [addProjectId, setAddProjectId] = useState('')
  const members = useMemo(() => teams.flatMap((team) => team.members.map((member) => ({ ...member, teamId: team.id, teamName: team.name, projectId: team.project_id }))), [teams])

  function projectTeams(projectId) {
    return teams.filter((team) => team.project_id === projectId)
  }

  function setAssignment(member, field, value) {
    setAssignments((current) => ({ ...current, [member.id]: { projectId: member.projectId, teamId: member.teamId, ...current[member.id], [field]: value } }))
  }

  async function handleAssign(member) {
    const selection = assignments[member.id] || member
    if (!selection.projectId || !selection.teamId) return
    setBusyMember(member.id)
    try {
      await assignTeamMember(member.id, selection.projectId, selection.teamId, profile)
      await onRefresh()
    } finally {
      setBusyMember(null)
    }
  }

  async function handleDelete(member) {
    if (!window.confirm(`Remove ${member.name} from the delivery team?`)) return
    setBusyMember(member.id)
    try {
      await deleteTeamMember(member.id, profile)
      await onRefresh()
    } finally {
      setBusyMember(null)
    }
  }

  async function handleCreate(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setAddError('')
    try {
      await createTeamMember({ project_id: form.get('project_id'), team_id: form.get('team_id'), name: form.get('name'), role: form.get('role'), initials: form.get('initials'), status: form.get('status') === 'available' ? 'Available' : 'In a sprint' }, profile)
      await onRefresh()
      setIsAddOpen(false)
    } catch (error) {
      setAddError(error.message.includes('401') ? 'Your session expired. Sign in again and retry.' : 'Unable to add this member. Check the project and team selection.')
    }
  }

  return <section className={styles.page}>
    <div className={styles.header}><div><p className={styles.kicker}>ADMINISTRATION</p><h1>Team management</h1><p>Assign delivery members across projects or remove them from the workspace.</p></div><div className={styles.headerActions}><div className={styles.badge}><Icon name="settings-2" size={15} /> Admin access</div><Button className={styles.addButton} variant="contained" startIcon={<Icon name="plus" size={15} />} onClick={() => { setAddError(''); setAddProjectId(projects[0]?.id || ''); setIsAddOpen(true) }}>Add member</Button></div></div>
    <div className={styles.notice}><strong>{members.length} active members</strong><span>Changes apply to the shared project directory.</span></div>
    <div className={styles.tableWrap}><div className={styles.tableHead}><span>Member</span><span>Current assignment</span><span>Move to project</span><span>Destination team</span><span>Actions</span></div>{members.map((member) => {
      const selection = assignments[member.id] || member
      const availableTeams = projectTeams(selection.projectId)
      return <div className={styles.row} key={member.id}><div className={styles.member}><span className={styles.avatar}>{member.initials}</span><span><strong>{member.name}</strong><small>{member.role}</small></span></div><div className={styles.current}><strong>{member.teamName}</strong><small>{projects.find((project) => project.id === member.projectId)?.name || 'Unassigned project'}</small></div><select value={selection.projectId} onChange={(event) => { const nextProject = event.target.value; const nextTeam = projectTeams(nextProject)[0]; setAssignments((current) => ({ ...current, [member.id]: { projectId: nextProject, teamId: nextTeam?.id || '' } })) }} aria-label={`Project for ${member.name}`}><option value="">Select project</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select><select value={availableTeams.some((team) => team.id === selection.teamId) ? selection.teamId : ''} onChange={(event) => setAssignment(member, 'teamId', event.target.value)} aria-label={`Team for ${member.name}`}><option value="">Select team</option>{availableTeams.map((team) => <option value={team.id} key={team.id}>{team.name}</option>)}</select><div className={styles.actions}><Button className={styles.assign} variant="contained" disabled={busyMember === member.id || !selection.projectId || !selection.teamId} onClick={() => handleAssign(member)}>{busyMember === member.id ? 'Saving...' : 'Assign'}</Button><Button className={styles.delete} variant="text" disabled={busyMember === member.id} onClick={() => handleDelete(member)}>Delete</Button></div></div>
    })}</div>
    {isAddOpen && <ActionDialog title="Add team member" description="Create a member and place them in a project team." onClose={() => setIsAddOpen(false)}><form className={styles.addForm} onSubmit={handleCreate}><label htmlFor="member-name">Full name</label><input id="member-name" name="name" required placeholder="e.g. Priya Shah" /><label htmlFor="member-role">Role</label><input id="member-role" name="role" required placeholder="e.g. Product Designer" /><div className={styles.formGrid}><div><label htmlFor="member-initials">Initials</label><input id="member-initials" name="initials" required maxLength="5" placeholder="PS" /></div><div><label htmlFor="member-status">Status</label><select id="member-status" name="status" defaultValue="available"><option value="available">Available</option><option value="sprint">In a sprint</option></select></div></div><label htmlFor="member-project">Project</label><select id="member-project" name="project_id" required value={addProjectId} onChange={(event) => setAddProjectId(event.target.value)}><option value="" disabled>Select project</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select><label htmlFor="member-team">Team</label><select id="member-team" name="team_id" required defaultValue=""><option value="" disabled>Select team</option>{teams.filter((team) => team.project_id === addProjectId).map((team) => <option value={team.id} key={team.id}>{team.name}</option>)}</select>{addError && <p className={styles.formError}>{addError}</p>}<button className={styles.formSubmit} type="submit"><Icon name="plus" size={15} /> Add member</button></form></ActionDialog>}
  </section>
}

export default TeamManagement
