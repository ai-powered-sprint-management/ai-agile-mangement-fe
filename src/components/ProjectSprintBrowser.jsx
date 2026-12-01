import { useEffect, useMemo, useState } from 'react'
import {
  createProject,
  createSprint,
  deleteProject,
  deleteSprint,
  getTeams,
  getProjectSprints,
  getSprintById,
  addSprintResource,
  updateProject,
  updateSprint,
  updateSprintResources,
  updateStory,
} from '../data/api'
import Icon from './Icon'
import StoryTable from './StoryTable'
import ActionDialog from './ActionDialog'
import styles from './ProjectSprintBrowser.module.css'

function ProjectSprintBrowser({ projects, projectsLoading, projectsError, teams, teamsError, query, isAdmin, onProjectsChange, onTeamsChange, defaultProjectId }) {
  const [projectId, setProjectId] = useState('')
  const [sprintSelection, setSprintSelection] = useState({ projectId: '', sprintId: '' })
  const [expandedSprintId, setExpandedSprintId] = useState('')
  const [sprintListResult, setSprintListResult] = useState({ projectId: '', sprints: [], error: '' })
  const [sprintDetailResult, setSprintDetailResult] = useState({ sprintId: '', sprint: null, error: '' })
  const [savingStoryId, setSavingStoryId] = useState('')
  const [assigneeError, setAssigneeError] = useState('')
  const [resourceSelection, setResourceSelection] = useState({ sprintId: '', memberIds: [] })
  const [savingResources, setSavingResources] = useState(false)
  const [resourceError, setResourceError] = useState('')
  const [addResourceOpen, setAddResourceOpen] = useState(false)
  const [addResourceMode, setAddResourceMode] = useState('existing')
  const [selectedWorkspaceMemberId, setSelectedWorkspaceMemberId] = useState('')
  const [destinationTeamId, setDestinationTeamId] = useState('')
  const [addingResource, setAddingResource] = useState(false)
  const [managementMode, setManagementMode] = useState('')
  const [managementTarget, setManagementTarget] = useState(null)
  const [managementError, setManagementError] = useState('')
  const [savingManagement, setSavingManagement] = useState(false)
  const selectedProjectId = projects.some((project) => project.id === projectId)
    ? projectId
    : projects.find((project) => project.id === defaultProjectId)?.id || projects.find((project) => project.code === 'NSP')?.id || projects[0]?.id || ''
  const sprintListIsCurrent = sprintListResult.projectId === selectedProjectId
  const sprints = sprintListIsCurrent ? sprintListResult.sprints : []
  const loadingSprints = Boolean(selectedProjectId) && !sprintListIsCurrent
  const sprintId = sprintSelection.projectId === selectedProjectId
    ? sprintSelection.sprintId
    : sprints[0]?.id || ''
  const sprintDetailIsCurrent = sprintDetailResult.sprintId === sprintId
  const sprint = sprintDetailIsCurrent ? sprintDetailResult.sprint : null
  const loadingStories = Boolean(sprintId) && !sprintDetailIsCurrent
  const error = (sprintListIsCurrent && sprintListResult.error) ||
    (sprintDetailIsCurrent && sprintDetailResult.error) ||
    ''
  const projectMembers = teams
    .filter((team) => team.project_id === selectedProjectId)
    .flatMap((team) => team.members)
  const projectTeams = teams.filter((team) => team.project_id === selectedProjectId)
  const availableWorkspaceMembers = teams
    .filter((team) => team.project_id !== selectedProjectId)
    .flatMap((team) => {
      const sourceProject = projects.find((project) => project.id === team.project_id)
      return team.members
        .filter((member) => member.status === 'Available')
        .map((member) => ({
          ...member,
          teamName: team.name,
          projectName: sourceProject?.name || 'Workspace',
        }))
    })
  const selectedResourceIds = resourceSelection.sprintId === sprint?.id
    ? resourceSelection.memberIds
    : (sprint?.resources || []).map((member) => member.id)
  const allocatedMembers = projectMembers.filter((member) => (sprint?.resources || []).some((resource) => resource.id === member.id))

  useEffect(() => {
    if (!selectedProjectId) return
    let active = true
    getProjectSprints(selectedProjectId)
      .then((items) => {
        if (!active) return
        setSprintListResult({ projectId: selectedProjectId, sprints: items, error: '' })
      })
      .catch((requestError) => {
        if (active) {
          setSprintListResult({ projectId: selectedProjectId, sprints: [], error: requestError.message })
        }
      })
    return () => {
      active = false
    }
  }, [selectedProjectId])

  useEffect(() => {
    if (!sprintId) return
    let active = true
    getSprintById(sprintId)
      .then((item) => {
        if (active) setSprintDetailResult({ sprintId, sprint: item, error: '' })
      })
      .catch((requestError) => {
        if (active) setSprintDetailResult({ sprintId, sprint: null, error: requestError.message })
      })
    return () => {
      active = false
    }
  }, [sprintId])

  const selectedProject = projects.find((project) => project.id === selectedProjectId)
  const visibleStories = useMemo(() => {
    const search = query.trim().toLowerCase()
    return (sprint?.stories || [])
      .filter(
        (story) =>
          !search ||
          story.key.toLowerCase().includes(search) ||
          story.title.toLowerCase().includes(search) ||
          story.owner_initials.toLowerCase().includes(search)
      )
      .map((story) => ({
        ...story,
        id: story.key,
        storyId: story.id,
        type: story.story_type,
        owner: story.owner_initials,
        ai: story.ai_signal,
        assigned_member_id: story.assigned_member_id,
      }))
  }, [query, sprint])

  const storyPoints = sprint?.stories.reduce((total, story) => total + story.points, 0) || 0
  const backlogExpanded = expandedSprintId === sprint?.id
  const backlogId = sprint ? `sprint-backlog-${sprint.id}` : undefined

  async function handleAssigneeChange(storyId, memberId) {
    setSavingStoryId(storyId)
    setAssigneeError('')
    try {
      const updatedStory = await updateStory(storyId, { assigned_member_id: memberId })
      setSprintDetailResult((current) => {
        if (current.sprintId !== sprintId || !current.sprint) return current
        return {
          ...current,
          sprint: {
            ...current.sprint,
            stories: current.sprint.stories.map((story) =>
              story.id === updatedStory.id ? updatedStory : story
            ),
          },
        }
      })
    } catch (requestError) {
      setAssigneeError(requestError.message)
    } finally {
      setSavingStoryId('')
    }
  }

  async function saveSprintResources() {
    if (!sprint) return
    setSavingResources(true)
    setResourceError('')
    try {
      const updatedSprint = await updateSprintResources(sprint.id, selectedResourceIds)
      setSprintDetailResult((current) => {
        if (current.sprintId !== updatedSprint.id || !current.sprint) return current
        return {
          ...current,
          sprint: { ...current.sprint, resources: updatedSprint.resources },
        }
      })
      setResourceSelection({
        sprintId: sprint.id,
        memberIds: updatedSprint.resources.map((member) => member.id),
      })
    } catch (requestError) {
      setResourceError(requestError.message)
    } finally {
      setSavingResources(false)
    }
  }

  function openAddResource() {
    setResourceError('')
    setAddResourceMode(availableWorkspaceMembers.length ? 'existing' : 'new')
    setSelectedWorkspaceMemberId(availableWorkspaceMembers[0]?.id || '')
    setDestinationTeamId(projectTeams[0]?.id || '')
    setAddResourceOpen(true)
  }

  async function handleAddSprintResource(event) {
    event.preventDefault()
    if (!sprint || !isAdmin) return
    setResourceError('')
    setAddingResource(true)
    const form = new FormData(event.currentTarget)
    try {
      const payload = {
        capacity_points_to_add: Number(form.get('capacity_points_to_add')),
      }
      if (projectTeams.length) {
        payload.team_id = destinationTeamId
      } else {
        payload.team_name = String(form.get('team_name') || '').trim()
      }
      if (addResourceMode === 'existing') {
        payload.member_id = selectedWorkspaceMemberId
      } else {
        payload.name = String(form.get('name') || '').trim()
        payload.role = String(form.get('role') || '').trim()
      }

      const updatedSprint = await addSprintResource(sprint.id, payload)
      setSprintDetailResult({ sprintId: updatedSprint.id, sprint: updatedSprint, error: '' })
      setResourceSelection({
        sprintId: updatedSprint.id,
        memberIds: updatedSprint.resources.map((member) => member.id),
      })
      setAddResourceOpen(false)
      try {
        onTeamsChange((await getTeams()))
      } catch (refreshError) {
        setResourceError(`Resource added to the sprint, but the team list could not refresh: ${refreshError.message}`)
      }
    } catch (requestError) {
      setResourceError(requestError.message)
    } finally {
      setAddingResource(false)
    }
  }

  function openManagementForm(mode, target = null) {
    setManagementMode(mode)
    setManagementTarget(target)
    setManagementError('')
  }

  async function saveProject(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const payload = {
      code: String(form.get('code')).trim(),
      name: String(form.get('name')).trim(),
      description: String(form.get('description')).trim(),
    }
    setSavingManagement(true)
    setManagementError('')
    try {
      const saved = managementMode === 'project-edit'
        ? await updateProject(managementTarget.id, payload)
        : await createProject(payload)
      const nextProjects = managementMode === 'project-edit'
        ? projects.map((project) => project.id === saved.id ? saved : project)
        : [...projects, saved]
      onProjectsChange(nextProjects)
      setProjectId(saved.id)
      setManagementMode('')
    } catch (requestError) {
      setManagementError(requestError.message)
    } finally {
      setSavingManagement(false)
    }
  }

  async function removeProject() {
    if (!selectedProject || !window.confirm(`Delete ${selectedProject.name} and its project data?`)) return
    setManagementError('')
    try {
      await deleteProject(selectedProject.id)
      const nextProjects = projects.filter((project) => project.id !== selectedProject.id)
      onProjectsChange(nextProjects)
      setProjectId(nextProjects[0]?.id || '')
      setSprintSelection({ projectId: '', sprintId: '' })
      setSprintListResult({ projectId: '', sprints: [], error: '' })
    } catch (requestError) {
      setManagementError(requestError.message)
    }
  }

  async function saveSprint(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const payload = {
      name: String(form.get('name')).trim(),
      start_date: form.get('start_date'),
      end_date: form.get('end_date'),
      capacity_points: Number(form.get('capacity_points')) || 0,
      goal: String(form.get('goal')).trim(),
    }
    setSavingManagement(true)
    setManagementError('')
    try {
      const saved = managementMode === 'sprint-edit'
        ? await updateSprint(managementTarget.id, payload)
        : await createSprint(selectedProjectId, payload)
      setSprintListResult((current) => ({
        ...current,
        projectId: selectedProjectId,
        sprints: managementMode === 'sprint-edit'
          ? current.sprints.map((item) => item.id === saved.id ? { ...item, ...saved } : item)
          : [saved, ...current.sprints],
      }))
      setSprintSelection({ projectId: selectedProjectId, sprintId: saved.id })
      setManagementMode('')
    } catch (requestError) {
      setManagementError(requestError.message)
    } finally {
      setSavingManagement(false)
    }
  }

  async function removeSprint(item) {
    if (!window.confirm(`Delete ${item.name}? Stories will remain in the project backlog.`)) return
    setManagementError('')
    try {
      await deleteSprint(item.id)
      const remaining = sprints.filter((sprintItem) => sprintItem.id !== item.id)
      setSprintListResult({ projectId: selectedProjectId, sprints: remaining, error: '' })
      if (sprintId === item.id) {
        setSprintSelection({ projectId: selectedProjectId, sprintId: remaining[0]?.id || '' })
        setSprintDetailResult({ sprintId: '', sprint: null, error: '' })
      }
    } catch (requestError) {
      setManagementError(requestError.message)
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p className={styles.eyebrow}>Project portfolio</p>
          <h1>Projects, sprints &amp; stories</h1>
          <p className={styles.description}>
            Browse every project and inspect the stories in each sprint.
          </p>
        </div>
        <span className={styles.projectCount}>
          <Icon name="layers" size={15} />
          {projectsLoading ? 'Loading projects…' : `${projects.length} projects`}
        </span>
      </header>

      <section className={styles.selectorCard} aria-label="Select project">
        <label>
          <span>Project</span>
          <select
            value={selectedProjectId}
            onChange={(event) => setProjectId(event.target.value)}
            disabled={!projects.length}
          >
            {!projects.length && <option value="">{projectsLoading ? 'Loading projects…' : 'No projects available'}</option>}
            {projects.map((project) => (
              <option value={project.id} key={project.id}>
                {project.name} ({project.code})
              </option>
            ))}
          </select>
        </label>
        {isAdmin && (
          <div className={styles.managementActions}>
            <button type="button" onClick={() => openManagementForm('project-create')}>New project</button>
            <button type="button" disabled={!selectedProject} onClick={() => openManagementForm('project-edit', selectedProject)}>Edit project</button>
            <button type="button" disabled={!selectedProject} onClick={removeProject}>Delete project</button>
          </div>
        )}
      </section>

      {isAdmin && managementMode.startsWith('project-') && (
        <form className={styles.managementForm} onSubmit={saveProject}>
          <h2>{managementMode === 'project-edit' ? 'Edit project' : 'Create project'}</h2>
          <label>Project code<input name="code" minLength="2" maxLength="20" defaultValue={managementTarget?.code || ''} required /></label>
          <label>Project name<input name="name" minLength="2" maxLength="120" defaultValue={managementTarget?.name || ''} required /></label>
          <label>Description<textarea name="description" maxLength="2000" defaultValue={managementTarget?.description || ''} rows="3" /></label>
          {managementError && <p role="alert" className={styles.error}>{managementError}</p>}
          <div className={styles.managementActions}><button type="submit" disabled={savingManagement}>{savingManagement ? 'Saving…' : 'Save project'}</button><button type="button" onClick={() => setManagementMode('')}>Cancel</button></div>
        </form>
      )}
      {managementError && !managementMode && <p role="alert" className={styles.error}>{managementError}</p>}

      {selectedProject && (
        <section className={styles.projectCard}>
          <div className={styles.projectMark}>{selectedProject.code.slice(0, 1)}</div>
          <div>
            <p className={styles.eyebrow}>{selectedProject.code}</p>
            <h2>{selectedProject.name}</h2>
            <p>{selectedProject.description}</p>
          </div>
          {isAdmin && <button className={styles.managementButton} type="button" onClick={() => openManagementForm('project-edit', selectedProject)}>Edit</button>}
        </section>
      )}

      <section className={styles.sprintListSection} aria-label="Project sprints">
        <div className={styles.sprintListHeading}>
          <div>
            <p className={styles.eyebrow}>Project timeline</p>
            <h2>All sprints <span>{sprints.length}</span></h2>
          </div>
          {isAdmin && <div className={styles.managementActions}><button type="button" disabled={!selectedProjectId} onClick={() => openManagementForm('sprint-create')}>New sprint</button></div>}
          {loadingSprints && <span className={styles.loading}>Loading sprints…</span>}
        </div>
        {isAdmin && managementMode.startsWith('sprint-') && (
          <form className={styles.managementForm} onSubmit={saveSprint}>
            <h2>{managementMode === 'sprint-edit' ? 'Edit sprint' : 'Create sprint'}</h2>
            <label>Sprint name<input name="name" minLength="2" maxLength="80" defaultValue={managementTarget?.name || ''} required /></label>
            <label>Start date<input name="start_date" type="date" defaultValue={managementTarget?.start_date || ''} required /></label>
            <label>End date<input name="end_date" type="date" defaultValue={managementTarget?.end_date || ''} required /></label>
            <label>Capacity points<input name="capacity_points" type="number" min="0" max="5000" defaultValue={managementTarget?.capacity_points || 0} required /></label>
            <label>Sprint goal<input name="goal" maxLength="240" defaultValue={managementTarget?.goal || ''} required /></label>
            {managementError && <p role="alert" className={styles.error}>{managementError}</p>}
            <div className={styles.managementActions}><button type="submit" disabled={savingManagement}>{savingManagement ? 'Saving…' : 'Save sprint'}</button><button type="button" onClick={() => setManagementMode('')}>Cancel</button></div>
          </form>
        )}
        {sprints.length > 0 && (
          <div className={styles.sprintGrid}>
            {sprints.map((item) => (
              <div className={styles.sprintManagementCard} key={item.id}>
              <button
                className={`${styles.sprintOption} ${
                  sprintId === item.id ? styles.sprintOptionActive : ''
                }`}
                type="button"
                aria-pressed={sprintId === item.id}
                onClick={() =>
                  setSprintSelection({
                    projectId: selectedProjectId,
                    sprintId: item.id,
                  })
                }
              >
                <span className={styles.sprintOptionTop}>
                  <strong>{item.name}</strong>
                  <Icon name="chevron-right" size={15} />
                </span>
                <span className={styles.sprintOptionDate}>
                  {item.start_date} – {item.end_date}
                </span>
                <span className={styles.sprintOptionCapacity}>
                  {item.capacity_points} point capacity
                </span>
              </button>
              {isAdmin && <div className={styles.sprintManagement}><button type="button" onClick={() => openManagementForm('sprint-edit', item)}>Edit</button><button type="button" onClick={() => removeSprint(item)}>Delete</button></div>}
              </div>
            ))}
          </div>
        )}
      </section>

      {(projectsError || error) && (
        <p className={styles.error} role="alert">{projectsError || error}</p>
      )}
      {!projectsError && !error && loadingStories && (
        <p className={styles.loading}>Loading sprint stories…</p>
      )}
      {sprint && (
        <>
          <section className={styles.sprintCard}>
            <div className={styles.sprintTitle}>
              <p className={styles.eyebrow}>Sprint details</p>
              <h2>{sprint.name}</h2>
              <p>{sprint.goal}</p>
            </div>
            <div className={styles.sprintStats}>
              <span><strong>{sprint.stories.length}</strong> stories</span>
              <span><strong>{storyPoints}</strong> points</span>
              <span><strong>{sprint.capacity_points}</strong> capacity</span>
              <span>{sprint.start_date} – {sprint.end_date}</span>
            </div>
            {isAdmin && <div className={styles.managementActions}><button type="button" onClick={() => openManagementForm('sprint-edit', sprint)}>Edit selected sprint</button></div>}
            <div className={styles.resourceAssignment}>
              <div className={styles.resourceHeading}>
                <strong>Sprint resources</strong>
                {isAdmin && (
                  <button className={styles.addResourceButton} type="button" onClick={openAddResource}>
                    <Icon name="users" size={14} /> Add resource
                  </button>
                )}
              </div>
              {projectMembers.length ? (
                <div className={styles.resourceOptions}>
                  {projectMembers.map((member) => (
                    <label key={member.id}>
                      <input
                        type="checkbox"
                        checked={selectedResourceIds.includes(member.id)}
                        onChange={(event) => {
                          const nextMemberIds = event.target.checked
                            ? [...selectedResourceIds, member.id]
                            : selectedResourceIds.filter((memberId) => memberId !== member.id)
                          setResourceSelection({ sprintId: sprint.id, memberIds: nextMemberIds })
                        }}
                      />
                      <span>{member.name}<small>{member.role}</small></span>
                    </label>
                  ))}
                </div>
              ) : teamsError ? (
                <p className={styles.error} role="alert">{teamsError}</p>
              ) : (
                <p className={styles.resourceHint}>No resources are assigned to this project yet.</p>
              )}
              <button
                className={styles.saveResources}
                type="button"
                onClick={saveSprintResources}
                disabled={savingResources || !projectMembers.length}
              >
                {savingResources ? 'Saving…' : 'Save sprint resources'}
              </button>
              {resourceError && <p className={styles.error} role="alert">{resourceError}</p>}
            </div>
          </section>
          <section className={styles.stories}>
            <div className={styles.storyHeading}>
              <button
                className={styles.storyToggle}
                type="button"
                aria-expanded={backlogExpanded}
                aria-controls={backlogId}
                onClick={() => setExpandedSprintId(backlogExpanded ? '' : sprint.id)}
              >
                <span className={styles.storyToggleCopy}>
                  <span className={styles.eyebrow}>Sprint backlog</span>
                  <span className={styles.storyToggleTitle}>
                    Stories <span>{visibleStories.length}{query.trim() ? ` / ${sprint.stories.length}` : ''}</span>
                  </span>
                </span>
                <Icon
                  name="chevron-right"
                  size={17}
                  className={`${styles.storyToggleIcon} ${backlogExpanded ? styles.storyToggleIconExpanded : ''}`}
                />
              </button>
              {loadingStories && <span className={styles.loading}>Loading stories…</span>}
            </div>
            <div id={backlogId} hidden={!backlogExpanded}>
              {backlogExpanded && (
                <>
                  {teamsError && <p className={styles.error} role="alert">{teamsError}</p>}
                  {assigneeError && <p className={styles.error} role="alert">{assigneeError}</p>}
                  <StoryTable
                    stories={visibleStories}
                    members={allocatedMembers}
                    onAssigneeChange={handleAssigneeChange}
                    savingStoryId={savingStoryId}
                  />
                </>
              )}
            </div>
          </section>
        </>
      )}
      {!projectsError && !error && loadingSprints && <p className={styles.loading}>Loading project sprints…</p>}
      {!projectsError && !error && !loadingSprints && !sprints.length && selectedProjectId && (
        <p className={styles.empty}>This project doesn’t have any sprints yet.</p>
      )}
      {addResourceOpen && (
        <ActionDialog
          title="Add sprint resource"
          description={`Add capacity to ${sprint?.name || 'this sprint'} by bringing in an available workspace member or adding someone new.`}
          onClose={() => !addingResource && setAddResourceOpen(false)}
          className={styles.resourceDialog}
        >
          <form className={styles.resourceForm} onSubmit={handleAddSprintResource}>
            {availableWorkspaceMembers.length > 0 && (
              <div className={styles.resourceMode}>
                <button
                  className={addResourceMode === 'existing' ? styles.resourceModeActive : ''}
                  type="button"
                  onClick={() => { setAddResourceMode('existing'); setResourceError('') }}
                >
                  Existing workspace member
                </button>
                <button
                  className={addResourceMode === 'new' ? styles.resourceModeActive : ''}
                  type="button"
                  onClick={() => { setAddResourceMode('new'); setResourceError('') }}
                >
                  New team member
                </button>
              </div>
            )}
            {addResourceMode === 'existing' && availableWorkspaceMembers.length > 0 ? (
              <label>
                Available team member
                <select
                  value={selectedWorkspaceMemberId}
                  onChange={(event) => setSelectedWorkspaceMemberId(event.target.value)}
                  required
                >
                  {availableWorkspaceMembers.map((member) => (
                    <option value={member.id} key={member.id}>
                      {member.name} · {member.role} · {member.teamName} ({member.projectName})
                    </option>
                  ))}
                </select>
                <small>Only members marked available are listed. Existing story and sprint assignments are checked before moving them.</small>
              </label>
            ) : (
              <div className={styles.newResourceFields}>
                <label>Full name<input name="name" minLength="2" maxLength="120" required placeholder="e.g. Priya Shah" /></label>
                <label>Role<input name="role" minLength="2" maxLength="120" required placeholder="e.g. Backend Developer" /></label>
              </div>
            )}
            {projectTeams.length > 0 ? (
              <label>
                Add to project team
                <select value={destinationTeamId} onChange={(event) => setDestinationTeamId(event.target.value)} required>
                  {projectTeams.map((team) => <option value={team.id} key={team.id}>{team.name}</option>)}
                </select>
              </label>
            ) : (
              <label>
                Create a team for this project
                <input name="team_name" minLength="2" maxLength="100" required placeholder="e.g. Delivery team" />
              </label>
            )}
            <label>
              Additional sprint capacity (points)
              <input name="capacity_points_to_add" type="number" min="0" max="5000" defaultValue="3" required />
              <small>Set a realistic capacity increase for this contributor; enter 0 to add the member without changing points.</small>
            </label>
            {resourceError && <p className={styles.error} role="alert">{resourceError}</p>}
            <button className={styles.addResourceSubmit} type="submit" disabled={addingResource}>
              {addingResource ? 'Adding resource…' : 'Add to project and sprint'}
            </button>
          </form>
        </ActionDialog>
      )}
    </div>
  )
}

export default ProjectSprintBrowser
