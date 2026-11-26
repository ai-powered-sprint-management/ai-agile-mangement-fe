import { useEffect, useState } from 'react'
import {
  createImpediment,
  deleteImpediment,
  getSprint,
  updateImpediment,
  updateSprintDetails,
} from '../data/api'
import styles from './ScrumCeremonyView.module.css'

function ScrumCeremonyView({ activeItem, projectId }) {
  const [sprintResult, setSprintResult] = useState({ status: 'loading', sprint: null, error: '' })
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const sprint = sprintResult.sprint
  const notesField = activeItem === 'Review' ? 'review_notes' : 'retrospective_notes'

  useEffect(() => {
    let active = true
    getSprint(projectId)
      .then((item) => {
        if (active) {
          setSprintResult({ status: 'loaded', sprint: item, error: '' })
          setNotes(activeItem === 'Review' ? item.review_notes || '' : item.retrospective_notes || '')
        }
      })
      .catch((error) => {
        if (active) setSprintResult({ status: 'error', sprint: null, error: error.message })
      })
    return () => {
      active = false
    }
  }, [activeItem, projectId])

  async function saveNotes(event) {
    event.preventDefault()
    setSaving(true)
    setActionError('')
    setActionMessage('')
    try {
      const updated = await updateSprintDetails(sprint.id, { [notesField]: notes })
      setSprintResult((current) => ({ ...current, sprint: { ...current.sprint, ...updated } }))
      setActionMessage('Ceremony notes saved.')
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function addImpediment(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setActionError('')
    try {
      const impediment = await createImpediment(sprint.id, {
        title: form.get('title'),
        description: form.get('description'),
      })
      setSprintResult((current) => ({
        ...current,
        sprint: { ...current.sprint, impediments: [...current.sprint.impediments, impediment] },
      }))
      formElement.reset()
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function toggleImpediment(impediment) {
    setActionError('')
    try {
      const updated = await updateImpediment(impediment.id, { resolved: !impediment.resolved })
      setSprintResult((current) => ({
        ...current,
        sprint: { ...current.sprint, impediments: current.sprint.impediments.map((item) => item.id === updated.id ? updated : item) },
      }))
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function removeImpediment(impedimentId) {
    if (!window.confirm('Delete this impediment?')) return
    setActionError('')
    try {
      await deleteImpediment(impedimentId)
      setSprintResult((current) => ({
        ...current,
        sprint: { ...current.sprint, impediments: current.sprint.impediments.filter((item) => item.id !== impedimentId) },
      }))
    } catch (error) {
      setActionError(error.message)
    }
  }

  const impediments = sprint?.impediments || []
  const content = activeItem === 'Review'
    ? { label: 'Sprint review', title: sprint?.goal || 'Review the sprint increment', text: 'Record stakeholder feedback, accepted work, and follow-up backlog items.' }
    : activeItem === 'Retrospective'
      ? { label: 'Retrospective', title: 'Inspect and adapt', text: 'Capture what helped delivery, what slowed the team, and one experiment for the next sprint.' }
      : { label: 'Impediments', title: `${impediments.filter((item) => !item.resolved).length} open impediments`, text: 'Track blockers affecting the team and mark them resolved when cleared.' }

  return (
    <main className={styles.page}>
      <p className={styles.eyebrow}>{content.label}</p>
      <h1>{content.title}</h1>
      {sprintResult.status === 'loading' ? (
        <p role="status" className={styles.copy}>Loading sprint data…</p>
      ) : sprintResult.error ? (
        <p role="alert" className={styles.error}>{sprintResult.error}</p>
      ) : (
        <>
          <p className={styles.copy}>{content.text}</p>
          <div className={styles.meta}><span>{sprint?.name || 'Current sprint'}</span><span>{sprint?.capacity_points || 0} point capacity</span></div>
          {actionError && <p role="alert" className={styles.error}>{actionError}</p>}
          {actionMessage && <p role="status" className={styles.success}>{actionMessage}</p>}
          {activeItem === 'Impediments' ? (
            <>
              <form className={styles.form} onSubmit={addImpediment}>
                <h2>Record an impediment</h2>
                <label>Title<input name="title" minLength="2" maxLength="240" required /></label>
                <label>Description<textarea name="description" maxLength="2000" rows="3" /></label>
                <button type="submit" className={styles.primary}>Add impediment</button>
              </form>
              {impediments.length ? impediments.map((item) => (
                <article className={styles.item} key={item.id}>
                  <div className={styles.itemHeading}><strong>{item.title}</strong><span>{item.resolved ? 'Resolved' : 'Open'}</span></div>
                  <p>{item.description || 'No description provided.'}</p>
                  <div className={styles.itemActions}>
                    <button type="button" onClick={() => toggleImpediment(item)}>{item.resolved ? 'Reopen' : 'Mark resolved'}</button>
                    <button type="button" onClick={() => removeImpediment(item.id)}>Delete</button>
                  </div>
                </article>
              )) : <p className={styles.copy}>No impediments have been recorded for this sprint.</p>}
            </>
          ) : (
            <form className={styles.form} onSubmit={saveNotes}>
              <label htmlFor="ceremony-notes">{activeItem} notes</label>
              <textarea id="ceremony-notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength="5000" rows="9" />
              <button type="submit" className={styles.primary} disabled={saving}>{saving ? 'Saving…' : 'Save notes'}</button>
            </form>
          )}
        </>
      )}
    </main>
  )
}

export default ScrumCeremonyView
