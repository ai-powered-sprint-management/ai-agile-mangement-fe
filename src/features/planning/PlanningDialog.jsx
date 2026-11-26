import { useState } from 'react'
import Button from '@mui/material/Button'
import ActionDialog from '../../components/ActionDialog'
import config from '../../data/appConfig.json'
import { apiRequest } from '../../data/api'
import styles from './PlanningDialog.module.css'

function getDefaultDueDate() {
  const dueDate = new Date()
  dueDate.setDate(dueDate.getDate() + 30)
  return dueDate.toISOString().slice(0, 10)
}

function getEarliestDueDate() {
  const dueDate = new Date()
  dueDate.setDate(dueDate.getDate() + 1)
  return dueDate.toISOString().slice(0, 10)
}

function PlanningDialog({ token, projectId, onClose, onSaved }) {
  const [plan, setPlan] = useState(null)
  const [selectedStories, setSelectedStories] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function generatePlan(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    form.set('project_id', projectId)

    try {
      const result = await apiRequest(config.api.planning, {
        method: 'POST',
        token,
        body: form,
      })
      setPlan(result)
      setSelectedStories(result.stories.map((_, index) => index))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function savePlan() {
    const stories = plan.stories.filter((_, index) => selectedStories.includes(index))
    if (!stories.length) {
      setError('Select at least one proposed story to add to the backlog.')
      return
    }

    setError('')
    setBusy(true)
    try {
      const savedStories = await apiRequest(config.api.planningSave, {
        method: 'POST',
        token,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: projectId, stories }),
      })
      await onSaved(savedStories)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  function toggleStory(index) {
    setSelectedStories((current) => current.includes(index)
      ? current.filter((selected) => selected !== index)
      : [...current, index])
  }

  const resourcePlan = plan?.resource_plan

  return <ActionDialog
    title={plan ? 'Review your sprint plan' : 'Generate a sprint plan'}
    description={plan
      ? `Review the proposed stories and delivery estimate based on ${plan.document_title}. Nothing is added until you approve it.`
      : 'Upload a Word requirements document. Orbit will extract requirements, propose estimated stories, and calculate a team-capacity plan.'}
    onClose={onClose}
  >
    {!plan ? <form className={styles.form} onSubmit={generatePlan}>
      <label htmlFor="requirements-file">Requirements document (.docx)</label>
      <input id="requirements-file" name="file" type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" required />
      <label htmlFor="target-date">Target completion date</label>
      <input id="target-date" name="due_date" type="date" min={getEarliestDueDate()} defaultValue={getDefaultDueDate()} required />
      <label htmlFor="sprint-length">Sprint length (days)</label>
      <input id="sprint-length" name="sprint_length_days" type="number" min="1" max="60" defaultValue="14" required />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Button className={styles.primary} variant="contained" type="submit" disabled={busy}>
        {busy ? 'Generating plan…' : 'Generate plan'}
      </Button>
      <p className={styles.note}>AI generation requires the backend to be running with a provider configured.</p>
    </form> : <div className={styles.review}>
      {resourcePlan && <section className={styles.capacity} aria-label="Capacity estimate">
        <div><strong>{resourcePlan.total_story_points}</strong><span>proposed points</span></div>
        <div><strong>{resourcePlan.sprints_needed}</strong><span>sprints estimated</span></div>
        <div><strong>{resourcePlan.feasible_by_due_date ? 'On track' : 'At risk'}</strong><span>for target date</span></div>
        <p>{resourcePlan.additional_resources > 0
          ? `${resourcePlan.additional_resources} additional team member(s) may be needed.`
          : `${resourcePlan.available_resources} team member(s) available; estimated capacity ${resourcePlan.team_capacity_points_per_sprint} points per sprint.`}</p>
      </section>}
      <div className={styles.storyList}>
        {plan.stories.map((story, index) => <label className={styles.story} key={`${story.title}-${index}`}>
          <input type="checkbox" checked={selectedStories.includes(index)} onChange={() => toggleStory(index)} />
          <span>
            <strong>{story.title}</strong>
            <small>{story.story_type} · {story.priority} · {story.points} points · {story.suggested_role}</small>
            <span className={styles.criteria}>{story.acceptance_criteria}</span>
          </span>
        </label>)}
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}>
        <Button className={styles.secondary} variant="outlined" disabled={busy} onClick={() => { setPlan(null); setError('') }}>Start over</Button>
        <Button className={styles.primary} variant="contained" disabled={busy || selectedStories.length === 0} onClick={savePlan}>
          {busy ? 'Saving…' : `Approve ${selectedStories.length} stories`}
        </Button>
      </div>
      <p className={styles.note}>Approved stories are saved to the project backlog, not assigned to a sprint.</p>
    </div>}
  </ActionDialog>
}

export default PlanningDialog
