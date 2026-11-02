import { useEffect, useMemo, useState } from 'react'
import { getProjectSprints, getSprintById, updateSprintResources, updateStory } from '../data/api'
import Icon from './Icon'
import StoryTable from './StoryTable'
import styles from './ProjectSprintBrowser.module.css'

function ProjectSprintBrowser({ projects, projectsLoading, projectsError, teams, teamsError, query }) {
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
  const selectedProjectId = projects.some((project) => project.id === projectId)
    ? projectId
    : projects.find((project) => project.code === 'NSP')?.id || projects[0]?.id || ''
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
      </section>

      {selectedProject && (
        <section className={styles.projectCard}>
          <div className={styles.projectMark}>{selectedProject.code.slice(0, 1)}</div>
          <div>
            <p className={styles.eyebrow}>{selectedProject.code}</p>
            <h2>{selectedProject.name}</h2>
            <p>{selectedProject.description}</p>
          </div>
        </section>
      )}

      <section className={styles.sprintListSection} aria-label="Project sprints">
        <div className={styles.sprintListHeading}>
          <div>
            <p className={styles.eyebrow}>Project timeline</p>
            <h2>All sprints <span>{sprints.length}</span></h2>
          </div>
          {loadingSprints && <span className={styles.loading}>Loading sprints…</span>}
        </div>
        {sprints.length > 0 && (
          <div className={styles.sprintGrid}>
            {sprints.map((item) => (
              <button
                className={`${styles.sprintOption} ${
                  sprintId === item.id ? styles.sprintOptionActive : ''
                }`}
                type="button"
                key={item.id}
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
            <div className={styles.resourceAssignment}>
              <strong>Sprint resources</strong>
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
    </div>
  )
}

export default ProjectSprintBrowser
