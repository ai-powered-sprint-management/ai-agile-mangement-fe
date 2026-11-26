import { useState } from "react";
import Button from "@mui/material/Button";
import Icon from "../../components/Icon";
import {
  generateRequirementPlan,
  savePlannedStories,
} from "../../data/api";
import styles from "./RequirementsPlanner.module.css";

function displayDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString();
}

function RequirementsPlanner({ projects, onStoriesAdded }) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [plannedProjectId, setPlannedProjectId] = useState("");
  const [minimumDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const day = String(tomorrow.getDate()).padStart(2, "0");
    return `${tomorrow.getFullYear()}-${month}-${day}`;
  });

  async function createPlan(event) {
    event.preventDefault();
    setError("");
    setPlan(null);
    setSavedCount(0);
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const selectedProjectId = formData.get("project_id");
    setProjectId(selectedProjectId);
    setPlannedProjectId(selectedProjectId);
    try {
      const result = await generateRequirementPlan(formData);
      setPlan(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function addStories() {
    setError("");
    setSaving(true);
    try {
      const created = await savePlannedStories(plannedProjectId, plan.stories);
      await onStoriesAdded(plannedProjectId);
      setSavedCount(created.length);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const resources = plan?.resource_plan;
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>AI-ASSISTED DELIVERY PLANNING</p>
        <h1>Requirements planner</h1>
        <p>
          Upload a Word business requirements document, choose a delivery
          target, and review an estimated backlog and resource plan.
        </p>
      </header>

      <section className={styles.panel}>
        <form className={styles.form} onSubmit={createPlan}>
          <label htmlFor="planner-project">Project</label>
          <select
            id="planner-project"
            name="project_id"
            value={projectId || projects[0]?.id || ""}
            onChange={(event) => setProjectId(event.target.value)}
            required
            disabled={!projects.length}
          >
            {projects.map((project) => (
              <option value={project.id} key={project.id}>
                {project.name}
              </option>
            ))}
          </select>

          <label htmlFor="requirements-file">Business requirements (.docx)</label>
          <input
            id="requirements-file"
            name="file"
            type="file"
            accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            required
          />
          <small className={styles.hint}>
            Maximum 10 MB. Text in paragraphs and tables is included.
          </small>

          <div className={styles.scheduleInputs}>
            <div>
              <label htmlFor="delivery-date">Target completion date</label>
              <input
                id="delivery-date"
                name="due_date"
                type="date"
                min={minimumDate}
                required
              />
            </div>
            <div>
              <label htmlFor="sprint-length">Sprint length (days)</label>
              <input
                id="sprint-length"
                name="sprint_length_days"
                type="number"
                min="1"
                max="60"
                defaultValue="14"
                required
              />
            </div>
          </div>

          <Button
            className={styles.submit}
            type="submit"
            variant="contained"
            disabled={loading || !(projectId || projects[0]?.id)}
            startIcon={<Icon name="sparkles" size={16} />}
          >
            {loading ? "Analyzing requirements..." : "Generate sprint plan"}
          </Button>
        </form>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>

      {plan && resources && (
        <section className={styles.results} aria-live="polite">
          <header className={styles.resultsHeader}>
            <div>
              <p className={styles.eyebrow}>PLAN FROM DOCUMENT</p>
              <h2>{plan.document_title}</h2>
            </div>
            <span>{plan.stories.length} proposed stories</span>
          </header>

          <div className={styles.metrics}>
            <article><small>Estimated effort</small><strong>{resources.total_story_points} points</strong></article>
            <article><small>Resources available</small><strong>{resources.available_resources}</strong></article>
            <article><small>Needed by target date</small><strong>{resources.required_resources}</strong></article>
            <article><small>Additional resources</small><strong>{resources.additional_resources}</strong></article>
            <article><small>Expected at current capacity</small><strong>{resources.expected_completion_date ? displayDate(resources.expected_completion_date) : "Unavailable"}</strong></article>
            <article><small>Target feasibility</small><strong>{resources.feasible_by_due_date ? "Within capacity" : "More resources needed"}</strong></article>
          </div>

          <p className={styles.assumption}>
            Estimate uses the project’s latest sprint capacity, current team-member
            availability, and the sprint length you selected. It is a planning
            estimate, not a delivery guarantee.
          </p>
          <p className={styles.roleTitle}>Resource demand by role</p>
          <div className={styles.roleList}>
            {resources.by_role.map((role) => (
              <span key={role.role}>
                {role.role}: {role.required} needed, {role.available} available
                {role.additional ? ` (+${role.additional})` : ""}
              </span>
            ))}
          </div>

          <div className={styles.storyList}>
            <h3>Proposed sprint stories</h3>
            {plan.stories.map((story, index) => (
              <article className={styles.story} key={`${story.title}-${index}`}>
                <div>
                  <strong>{story.title}</strong>
                  <p>{story.acceptance_criteria}</p>
                </div>
                <span>{story.priority} · {story.points} pts · {story.suggested_role}</span>
              </article>
            ))}
          </div>

          <div className={styles.schedule}>
            <h3>Suggested sprint allocation</h3>
            {resources.sprint_schedule.length ? (
              resources.sprint_schedule.map((sprint) => (
                <article key={sprint.sprint_number}>
                  <div>
                    <strong>Sprint {sprint.sprint_number}</strong>
                    <small>{displayDate(sprint.start_date)} – {displayDate(sprint.end_date)}</small>
                  </div>
                  <span className={sprint.capacity_exceeded ? styles.overCapacity : ""}>
                    {sprint.planned_points} / {sprint.capacity_points} points
                  </span>
                  <ul>
                    {sprint.story_titles.map((title) => <li key={title}>{title}</li>)}
                  </ul>
                </article>
              ))
            ) : (
              <p>No available team capacity was found, so no sprint allocation can be estimated.</p>
            )}
          </div>

          <div className={styles.approval}>
            {savedCount > 0 ? (
              <p role="status">{savedCount} stories added to the project backlog.</p>
            ) : (
              <Button
                className={styles.submit}
                variant="contained"
                onClick={addStories}
                disabled={saving}
                startIcon={<Icon name="check" size={16} />}
              >
                {saving ? "Adding stories..." : "Approve and add stories to backlog"}
              </Button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export default RequirementsPlanner;
