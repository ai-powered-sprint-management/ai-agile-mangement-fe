import { useEffect, useMemo, useState } from 'react'
import { getProjectStories, getProjectSprints, updateStory } from '../../data/api'
import StoryTable from '../../components/StoryTable'
import styles from './BacklogPage.module.css'

const pageSize = 50

function BacklogPage({ projects, projectsLoading, projectsError, query, defaultProjectId, members = [], onStorySelect, onProjectDataChanged }) {
  const [projectId, setProjectId] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [offset, setOffset] = useState(0)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [savingStoryId, setSavingStoryId] = useState('')
  const [sprintsResult, setSprintsResult] = useState({ projectId: '', sprints: [] })
  const [sprintsError, setSprintsError] = useState('')

  const selectedProjectId = projects.some((project) => project.id === projectId)
    ? projectId
    : projects.find((project) => project.id === defaultProjectId)?.id || projects.find((project) => project.code === 'NSP')?.id || projects[0]?.id || ''

  useEffect(() => {
    if (!selectedProjectId) return undefined
    let active = true
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      getProjectStories(selectedProjectId, {
        offset,
        limit: pageSize,
        status,
        priority,
        search: query.trim(),
      })
        .then((page) => {
          if (active) setResult({ projectId: selectedProjectId, page })
        })
        .catch((requestError) => {
          if (active) setError(requestError.message)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 200)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [selectedProjectId, offset, status, priority, query])

  useEffect(() => {
    if (!selectedProjectId) return undefined
    let active = true
    getProjectSprints(selectedProjectId)
      .then((sprints) => {
        if (active) {
          setSprintsResult({ projectId: selectedProjectId, sprints })
          setSprintsError('')
        }
      })
      .catch((requestError) => {
        if (active) setSprintsError(requestError.message)
      })
    return () => {
      active = false
    }
  }, [selectedProjectId])

  const stories = useMemo(
    () => (result?.projectId === selectedProjectId ? result.page.stories : []).map((story) => ({
      ...story,
      id: story.key,
      recordId: story.id,
      storyId: story.id,
      type: story.story_type,
      owner: story.owner_initials,
      ai: story.ai_signal,
      acceptanceCriteria: story.acceptance_criteria || '',
    })),
    [result, selectedProjectId],
  )

  async function changeStatus(storyId, nextStatus) {
    setSavingStoryId(storyId)
    setError('')
    try {
      const updated = await updateStory(storyId, { status: nextStatus })
      setResult((current) => {
        if (!current || current.projectId !== selectedProjectId) return current
        const previous = current.page.stories.find((story) => story.id === storyId)
        const remainsVisible = (!status || updated.status === status) &&
          (!priority || updated.priority === priority)
        return {
          ...current,
          page: {
            ...current.page,
            total: previous && !remainsVisible ? Math.max(0, current.page.total - 1) : current.page.total,
            stories: current.page.stories.flatMap((story) => {
              if (story.id !== storyId) return [story]
              return remainsVisible ? [updated] : []
            }),
          },
        }
      })
      await onProjectDataChanged?.(selectedProjectId)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingStoryId('')
    }
  }

  async function changeSprint(storyId, nextSprintId) {
    setSavingStoryId(storyId)
    setError('')
    try {
      const updated = await updateStory(storyId, { sprint_id: nextSprintId })
      setResult((current) => {
        if (!current || current.projectId !== selectedProjectId) return current
        return {
          ...current,
          page: {
            ...current.page,
            stories: current.page.stories.map((story) => story.id === storyId ? updated : story),
          },
        }
      })
      await onProjectDataChanged?.(selectedProjectId)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingStoryId('')
    }
  }

  const total = result?.projectId === selectedProjectId ? result.page.total : 0
  const selectedProject = projects.find((project) => project.id === selectedProjectId)

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Delivery workspace</p>
          <h1>Product backlog</h1>
          <p>Search, filter, and update stories across the selected project.</p>
        </div>
        <strong className={styles.total}>{projectsLoading ? 'Loading…' : `${total} stories`}</strong>
      </header>

      {projectsError && <p className={styles.error} role="alert">{projectsError}</p>}
      <section className={styles.filters} aria-label="Backlog filters">
        <label>
          Project
          <select
            value={selectedProjectId}
            onChange={(event) => {
              setProjectId(event.target.value)
              setOffset(0)
            }}
            disabled={projectsLoading || !projects.length}
          >
            {!projects.length && <option value="">{projectsLoading ? 'Loading projects…' : 'No projects available'}</option>}
            {projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(event) => { setStatus(event.target.value); setOffset(0) }}>
            <option value="">All statuses</option>
            <option value="To do">To do</option>
            <option value="In progress">In progress</option>
            <option value="In review">In review</option>
            <option value="Done">Done</option>
          </select>
        </label>
        <label>
          Priority
          <select value={priority} onChange={(event) => { setPriority(event.target.value); setOffset(0) }}>
            <option value="">All priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </label>
      </section>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading && <p className={styles.loading} role="status">Loading backlog…</p>}
      {!loading && !error && selectedProject && (
        <>
          <div className={styles.resultsHeading}>
            <h2>{selectedProject.name}</h2>
            <span>{query.trim() ? `Search: “${query.trim()}”` : 'Project stories'}</span>
          </div>
          <StoryTable
            stories={stories}
            members={members}
            sprints={sprintsResult.projectId === selectedProjectId ? sprintsResult.sprints : []}
            onStatusChange={changeStatus}
            onSprintChange={changeSprint}
            savingStoryId={savingStoryId}
            onStorySelect={onStorySelect}
          />
          {sprintsError && <p className={styles.error} role="alert">Sprint assignments are unavailable: {sprintsError}</p>}
          <nav className={styles.pagination} aria-label="Backlog pages">
            <span>{total ? `${offset + 1}–${Math.min(offset + pageSize, total)} of ${total}` : 'No stories found'}</span>
            <div>
              <button type="button" onClick={() => setOffset(Math.max(0, offset - pageSize))} disabled={offset === 0 || loading}>Previous</button>
              <button type="button" onClick={() => setOffset(offset + pageSize)} disabled={offset + pageSize >= total || loading}>Next</button>
            </div>
          </nav>
        </>
      )}
    </section>
  )
}

export default BacklogPage
