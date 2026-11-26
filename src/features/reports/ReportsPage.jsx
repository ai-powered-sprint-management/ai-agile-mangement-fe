import { useEffect, useState } from 'react'
import { getProjectReport } from '../../data/api'
import styles from './ReportsPage.module.css'

function ReportsPage({ projects, projectsLoading, projectsError, defaultProjectId }) {
  const [projectId, setProjectId] = useState('')
  const [reportResult, setReportResult] = useState({ projectId: '', report: null, error: '' })

  const selectedProjectId = projects.some((project) => project.id === projectId)
    ? projectId
    : projects.find((project) => project.id === defaultProjectId)?.id || projects.find((project) => project.code === 'NSP')?.id || projects[0]?.id || ''

  useEffect(() => {
    if (!selectedProjectId) return undefined
    let active = true
    getProjectReport(selectedProjectId)
      .then((report) => {
        if (active) setReportResult({ projectId: selectedProjectId, report, error: '' })
      })
      .catch((requestError) => {
        if (active) setReportResult({ projectId: selectedProjectId, report: null, error: requestError.message })
      })
    return () => {
      active = false
    }
  }, [selectedProjectId])

  const resultIsCurrent = reportResult.projectId === selectedProjectId
  const report = resultIsCurrent ? reportResult.report : null
  const loading = Boolean(selectedProjectId) && !resultIsCurrent
  const error = resultIsCurrent ? reportResult.error : ''
  const maxSprintPoints = Math.max(1, ...(report?.recent_sprints || []).map((sprint) => sprint.planned_points))

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Project insights</p>
          <h1>Delivery reports</h1>
          <p>Project story progress, effort, and recent sprint delivery.</p>
        </div>
        <label className={styles.projectPicker}>
          Project
          <select
            value={selectedProjectId}
            onChange={(event) => setProjectId(event.target.value)}
            disabled={projectsLoading || !projects.length}
          >
            {!projects.length && <option value="">{projectsLoading ? 'Loading projects…' : 'No projects available'}</option>}
            {projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}
          </select>
        </label>
      </header>

      {projectsError && <p className={styles.error} role="alert">{projectsError}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading && <p className={styles.loading} role="status">Loading project report…</p>}
      {!loading && report && (
        <>
          <section className={styles.metrics}>
            <article><span>Total stories</span><strong>{report.total_stories}</strong></article>
            <article><span>Planned points</span><strong>{report.planned_points}</strong></article>
            <article><span>Completed points</span><strong>{report.completed_points}</strong></article>
            <article><span>Assigned stories</span><strong>{report.assigned_stories} / {report.total_stories}</strong></article>
          </section>
          <section className={styles.reportGrid}>
            <article className={styles.panel}>
              <h2>Stories by status</h2>
              {report.statuses.map((item) => (
                <div className={styles.breakdown} key={item.label}>
                  <div><span>{item.label}</span><strong>{item.count}</strong></div>
                  <span className={styles.bar}><i style={{ width: `${report.total_stories ? item.count / report.total_stories * 100 : 0}%` }} /></span>
                </div>
              ))}
            </article>
            <article className={styles.panel}>
              <h2>Stories by priority</h2>
              {report.priorities.map((item) => (
                <div className={styles.breakdown} key={item.label}>
                  <div><span>{item.label}</span><strong>{item.count}</strong></div>
                  <span className={styles.bar}><i style={{ width: `${report.total_stories ? item.count / report.total_stories * 100 : 0}%` }} /></span>
                </div>
              ))}
            </article>
          </section>
          <section className={styles.panel}>
            <div className={styles.sprintHeader}>
              <h2>Recent sprint delivery</h2>
              <span>Last {report.recent_sprints.length} sprints</span>
            </div>
            {report.recent_sprints.length ? report.recent_sprints.map((sprint) => (
              <article className={styles.sprintRow} key={sprint.id}>
                <div className={styles.sprintInfo}>
                  <strong>{sprint.name}</strong>
                  <span>{sprint.start_date} · {sprint.story_count} stories · {sprint.completed_points}/{sprint.planned_points} points completed</span>
                </div>
                <span className={styles.bar}><i style={{ width: `${sprint.planned_points / maxSprintPoints * 100}%` }} /></span>
              </article>
            )) : <p className={styles.loading}>No sprints are available for this project.</p>}
          </section>
        </>
      )}
    </section>
  )
}

export default ReportsPage
