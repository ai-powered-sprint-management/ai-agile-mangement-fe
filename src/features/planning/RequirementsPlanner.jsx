import { useRef, useState } from "react";
import Button from "@mui/material/Button";
import Icon from "../../components/Icon";
import ActionDialog from "../../components/ActionDialog";
import {
  generateRequirementPlan,
  savePlannedStories,
  setupProject,
} from "../../data/api";
import styles from "./RequirementsPlanner.module.css";

function displayDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString();
}

function RequirementsPlanner({ projects, teams, isAdmin, onProjectCreated, onStoriesAdded }) {
  const [projectId, setProjectId] = useState(projects[0]?.id || "");
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState("");
  const [setupError, setSetupError] = useState("");
  const [setupNotice, setSetupNotice] = useState("");
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupMembers, setSetupMembers] = useState([]);
  const [existingMemberIds, setExistingMemberIds] = useState([]);
  const nextMemberId = useRef(1);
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

  function openProjectSetup() {
    setSetupError("");
    setSetupMembers([]);
    setExistingMemberIds([]);
    nextMemberId.current = 1;
    setSetupOpen(true);
  }

  function updateSetupMember(id, field, value) {
    setSetupMembers((current) => current.map((member) => (
      member.id === id ? { ...member, [field]: value } : member
    )));
  }

  async function createProjectSetup(event) {
    event.preventDefault();
    setSetupError("");
    if (!setupMembers.length && !existingMemberIds.length) {
      setSetupError("Choose at least one available workspace member or add a new team member.");
      return;
    }
    setSetupBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const setup = await setupProject({
        name: String(form.get("project_name")).trim(),
        code: String(form.get("project_code")).trim(),
        description: String(form.get("project_description")).trim(),
        team_name: String(form.get("team_name")).trim(),
        members: setupMembers.map(({ name, role }) => ({
          name: name.trim(),
          role: role.trim(),
        })),
        existing_member_ids: existingMemberIds,
      });
      onProjectCreated(setup);
      setProjectId(setup.project.id);
      setPlan(null);
      setSavedCount(0);
      setSetupNotice(`${setup.project.name} and its delivery team are ready. Upload the requirements document to continue.`);
      setSetupOpen(false);
    } catch (requestError) {
      setSetupError(requestError.message);
    } finally {
      setSetupBusy(false);
    }
  }

  const availableWorkspaceMembers = teams
    .filter((team) => team.project_id)
    .flatMap((team) => {
      const sourceProject = projects.find((project) => project.id === team.project_id);
      return team.members
        .filter((member) => member.status === "Available")
        .map((member) => ({
          ...member,
          teamId: team.id,
          teamName: team.name,
          projectName: sourceProject?.name || "Workspace",
        }));
    });

  async function createPlan(event) {
    event.preventDefault();
    setError("");
    setSetupNotice("");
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
          <div className={styles.projectSelectRow}>
            <select
              id="planner-project"
              name="project_id"
              value={projectId || projects[0]?.id || ""}
              onChange={(event) => setProjectId(event.target.value)}
              required
              disabled={!projects.length}
            >
              {!projects.length && <option value="">No projects yet</option>}
              {projects.map((project) => (
                <option value={project.id} key={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
            {isAdmin && (
              <Button
                className={styles.createProjectButton}
                type="button"
                variant="outlined"
                onClick={openProjectSetup}
                startIcon={<Icon name="plus" size={15} />}
              >
                Create project
              </Button>
            )}
          </div>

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
        {setupNotice && <p className={styles.setupNotice} role="status">{setupNotice}</p>}
      </section>

      {setupOpen && (
        <ActionDialog
          title="Set up a new project"
          description="Create the project, a two-week starter sprint, and its first delivery team. You can upload requirements as soon as setup is complete."
          onClose={() => !setupBusy && setSetupOpen(false)}
          className={styles.setupDialog}
        >
          <form className={styles.setupForm} onSubmit={createProjectSetup}>
            <div className={styles.setupProjectFields}>
              <div>
                <label htmlFor="setup-project-name">Project name</label>
                <input id="setup-project-name" name="project_name" required minLength="2" maxLength="120" placeholder="e.g. Customer Portal" />
              </div>
              <div>
                <label htmlFor="setup-project-code">Project code</label>
                <input id="setup-project-code" name="project_code" required minLength="2" maxLength="20" placeholder="e.g. PORTAL" />
              </div>
            </div>
            <label htmlFor="setup-project-description">Project goal</label>
            <textarea id="setup-project-description" name="project_description" maxLength="2000" rows="2" placeholder="What outcome should this project deliver?" />
            <label htmlFor="setup-team-name">First team name</label>
            <input id="setup-team-name" name="team_name" required minLength="2" maxLength="100" placeholder="e.g. Product delivery team" />
            <div className={styles.setupMembersHeading}>
              <div><strong>Build your delivery team</strong><small>Choose available workspace people or add new team members.</small></div>
              <button
                className={styles.addDeveloper}
                type="button"
                disabled={setupMembers.length + existingMemberIds.length >= 30}
                onClick={() => {
                  setSetupMembers((current) => [...current, { id: nextMemberId.current, name: "", role: "" }]);
                  nextMemberId.current += 1;
                }}
              >
                <Icon name="plus" size={13} /> Add member
              </button>
            </div>
            <section className={styles.availableResources} aria-label="Available workspace members">
              <div className={styles.resourceSectionHeader}>
                <strong>Available in your workspace</strong>
                <span>{existingMemberIds.length} selected</span>
              </div>
              {availableWorkspaceMembers.length ? (
                <div className={styles.resourceList}>
                  {availableWorkspaceMembers.map((member) => (
                    <label className={styles.resourceOption} key={member.id}>
                      <input
                        type="checkbox"
                        checked={existingMemberIds.includes(member.id)}
                        disabled={!existingMemberIds.includes(member.id) && setupMembers.length + existingMemberIds.length >= 30}
                        onChange={(event) => {
                          setExistingMemberIds((current) => event.target.checked
                            ? [...current, member.id]
                            : current.filter((id) => id !== member.id))
                        }}
                      />
                      <span className={styles.resourceAvatar}>{member.initials}</span>
                      <span className={styles.resourceDetails}>
                        <strong>{member.name}</strong>
                        <small>{member.role} · {member.teamName} · {member.projectName}</small>
                      </span>
                      <span className={styles.availableBadge}>Available</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className={styles.noResources}>No available existing members found. Add new team members below.</p>
              )}
              <p className={styles.resourceNote}>Selected people move into this project’s new team. Members tied to another project’s stories or sprints can’t be moved until those assignments are cleared.</p>
            </section>
            <div className={styles.setupMemberList}>
              {setupMembers.map((member, index) => (
                <div className={styles.setupMemberRow} key={member.id}>
                  <div>
                    <label htmlFor={`setup-member-name-${member.id}`}>New member {index + 1}</label>
                    <input
                      id={`setup-member-name-${member.id}`}
                      value={member.name}
                      onChange={(event) => updateSetupMember(member.id, "name", event.target.value)}
                      required
                      minLength="2"
                      maxLength="120"
                      placeholder="Full name"
                    />
                  </div>
                  <div>
                    <label htmlFor={`setup-member-role-${member.id}`}>Role</label>
                    <input
                      id={`setup-member-role-${member.id}`}
                      value={member.role}
                      onChange={(event) => updateSetupMember(member.id, "role", event.target.value)}
                      required
                      minLength="2"
                      maxLength="120"
                      placeholder="e.g. Backend Developer"
                    />
                  </div>
                  {setupMembers.length > 1 && (
                    <button
                      className={styles.removeDeveloper}
                      type="button"
                      aria-label={`Remove member ${index + 1}`}
                      onClick={() => setSetupMembers((current) => current.filter((item) => item.id !== member.id))}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
            {setupError && <p className={styles.error} role="alert">{setupError}</p>}
            <Button className={styles.setupSubmit} type="submit" variant="contained" disabled={setupBusy} startIcon={<Icon name="users" size={15} />}>
              {setupBusy ? "Creating project and team..." : "Create project and team"}
            </Button>
          </form>
        </ActionDialog>
      )}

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
