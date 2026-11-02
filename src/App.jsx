import { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import config from "./data/appConfig.json";
import Icon from "./components/Icon";
import LoginPage from "./features/auth/pages/LoginPage";
import Sidebar from "./components/Sidebar";
import MetricCard from "./components/MetricCard";
import VelocityCard from "./components/VelocityCard";
import StoryTable from "./components/StoryTable";
import SummaryCard from "./components/SummaryCard";
import ActionDialog, { InfoDialog } from "./components/ActionDialog";
import TeamDirectory from "./features/team/TeamDirectory";
import TeamManagement from "./features/team/TeamManagement";
import ScrumCeremonyView from "./components/ScrumCeremonyView";
import RequirementsPlanner from "./features/planning/RequirementsPlanner";
import ProjectSprintBrowser from "./components/ProjectSprintBrowser";
import BacklogPage from "./features/backlog/BacklogPage";
import ReportsPage from "./features/reports/ReportsPage";
import {
  createStory,
  getProjects,
  getProjectReport,
  getSprint,
  getTaskStatus,
  getTeams,
  requestPlanning,
} from "./data/api";
import styles from "./App.module.css";

function normalizeTeams(items) {
  return items.map((team) => ({
    ...team,
    shortName: team.short_name,
    icon:
      team.short_name === "DevOps"
        ? "cloud-cog"
        : team.short_name === "AI / ML"
        ? "brain-circuit"
        : team.short_name === "Backend"
        ? "server"
        : "layout-dashboard",
    color:
      team.short_name === "DevOps"
        ? "purple"
        : team.short_name === "AI / ML"
        ? "green"
        : team.short_name === "Backend"
        ? "orange"
        : "blue",
    members: team.members.map((member) => ({
      ...member,
      status: member.status === "sprint" ? "In a sprint" : member.status,
    })),
  }));
}

function App() {
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("orbit-profile"));
    } catch {
      return null;
    }
  });
  const [activeItem, setActiveItem] = useState("Overview");
  const [query, setQuery] = useState("");
  const [stories, setStories] = useState([]);
  const [storiesLoading, setStoriesLoading] = useState(true);
  const [storiesError, setStoriesError] = useState("");
  const [storyCreateError, setStoryCreateError] = useState("");
  const [currentSprint, setCurrentSprint] = useState(null);
  const [overviewReport, setOverviewReport] = useState(null);
  const [overviewReportLoading, setOverviewReportLoading] = useState(true);
  const [overviewReportError, setOverviewReportError] = useState("");
  const [teams, setTeams] = useState(config.teams);
  const [teamsError, setTeamsError] = useState("");
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [workspaceProjectId, setWorkspaceProjectId] = useState(() => localStorage.getItem("orbit-workspace-project-id") || "");
  const [preferences, setPreferences] = useState(() => {
    try {
      return { compact: false, reducedMotion: false, ...JSON.parse(localStorage.getItem("orbit-preferences") || "{}") };
    } catch {
      return { compact: false, reducedMotion: false };
    }
  });
  const [dialog, setDialog] = useState(null);
  const [filter, setFilter] = useState("All");
  const [selectedPersona, setSelectedPersona] = useState(null);
  const [selectedMember, setSelectedMember] = useState(null);
  const [planningState, setPlanningState] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const isAuthenticated = Boolean(profile);
  const personas = teams.flatMap((team) =>
    team.members.map((member) => ({
      ...member,
      teamName: team.name,
      teamColor: team.color,
    }))
  );
  const activePersona = selectedPersona || personas[0];
  const sprintStories = currentSprint?.stories || [];
  const completedStories = sprintStories.filter((story) => story.status === "Done");
  const plannedPoints = sprintStories.reduce((total, story) => total + story.points, 0);
  const completedPoints = completedStories.reduce((total, story) => total + story.points, 0);
  const overviewSummary = currentSprint
    ? {
        title: completedStories.length === sprintStories.length
          ? "Sprint work is complete"
          : `${completedStories.length} of ${sprintStories.length} stories complete`,
        body: `${completedPoints} of ${plannedPoints} planned points are complete. ${sprintStories.length - completedStories.length} stories remain in ${currentSprint.name}.`,
        signals: [
          { label: "Completed", value: `${completedStories.length} / ${sprintStories.length} stories` },
          { label: "Remaining", value: `${plannedPoints - completedPoints} points` },
        ],
      }
    : config.summary;
  const velocityHistory = overviewReport?.recent_sprints
    ? [...overviewReport.recent_sprints]
        .reverse()
        .map((sprint) => ({
          label: sprint.name.replace(/^Sprint\s+/i, "S"),
          value: sprint.completed_points,
        }))
    : [];
  const sprintMetrics = currentSprint
    ? [
        {
          label: "Sprint progress",
          value: `${sprintStories.length ? Math.round((completedStories.length / sprintStories.length) * 100) : 0}%`,
          detail: `${completedStories.length} of ${sprintStories.length} stories complete`,
          tone: "mint",
          icon: "circle-check",
        },
        {
          label: "Team capacity",
          value: `${currentSprint.capacity_points ? Math.round((plannedPoints / currentSprint.capacity_points) * 100) : 0}%`,
          detail: `${plannedPoints} of ${currentSprint.capacity_points} points planned`,
          tone: "blue",
          icon: "battery-medium",
        },
        {
          label: "Points delivered",
          value: `${completedPoints}`,
          detail: `${plannedPoints - completedPoints} points remaining`,
          tone: "yellow",
          icon: "sparkles",
        },
      ]
    : config.metrics;
  const visibleStories = stories.filter(
    (story) =>
      (filter === "All" || story.priority === filter) &&
      (story.title.toLowerCase().includes(query.toLowerCase()) ||
        story.id.toLowerCase().includes(query.toLowerCase()))
  );
  const overviewStories = visibleStories.slice(0, 5);

  useEffect(() => {
    if (!isAuthenticated) return;
    getTeams()
      .then((items) => {
        setTeams(normalizeTeams(items));
        setTeamsError("");
      })
      .catch((error) => setTeamsError(error.message));
    getProjects()
      .then((items) => {
        setProjects(items);
        setProjectsError("");
        const project = items.find((item) => item.id === localStorage.getItem("orbit-workspace-project-id")) ||
          items.find((item) => item.code === "NSP") || items[0];
        if (!project) {
          setOverviewReportError("No projects are available for the overview report.");
          setOverviewReportLoading(false);
          return;
        }
        if (project.id !== localStorage.getItem("orbit-workspace-project-id")) {
          setWorkspaceProjectId(project.id);
          localStorage.setItem("orbit-workspace-project-id", project.id);
        }
      })
      .catch((error) => {
        setProjectsError(error.message);
        setOverviewReportError(error.message);
        setOverviewReportLoading(false);
      })
      .finally(() => setProjectsLoading(false));
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !projects.some((project) => project.id === workspaceProjectId)) return;
    let active = true;
    const timer = setTimeout(() => {
      setStoriesLoading(true);
      setOverviewReportLoading(true);
      getSprint(workspaceProjectId)
        .then((sprint) => {
          if (!active) return;
          setCurrentSprint(sprint);
          setStoriesError("");
          setStories(sprint.stories.map((item) => ({
            ...item,
            id: item.key,
            type: item.story_type,
            owner: item.owner_initials,
            ai: item.ai_signal,
          })));
        })
        .catch((error) => { if (active) setStoriesError(error.message); })
        .finally(() => { if (active) setStoriesLoading(false); });
      getProjectReport(workspaceProjectId)
        .then((report) => {
          if (!active) return;
          setOverviewReport(report);
          setOverviewReportError("");
        })
        .catch((error) => { if (active) setOverviewReportError(error.message); })
        .finally(() => { if (active) setOverviewReportLoading(false); });
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isAuthenticated, projects, workspaceProjectId]);

  useEffect(() => {
    localStorage.setItem("orbit-preferences", JSON.stringify(preferences));
  }, [preferences]);

  useEffect(() => {
    function handleAuthExpired() {
      setProfile(null);
      setSelectedPersona(null);
    }
    window.addEventListener("orbit-auth-expired", handleAuthExpired);
    return () =>
      window.removeEventListener("orbit-auth-expired", handleAuthExpired);
  }, []);

  if (!isAuthenticated) {
    return (
      <LoginPage
        config={config}
        onLogin={(nextProfile) => {
          localStorage.setItem("orbit-profile", JSON.stringify(nextProfile));
          setProfile(nextProfile);
        }}
      />
    );
  }

  function logout() {
    localStorage.removeItem("orbit-profile");
    setProfile(null);
    setSelectedPersona(null);
  }

  function changeWorkspace(event) {
    event.preventDefault();
    const nextProjectId = new FormData(event.currentTarget).get("project_id");
    if (!projects.some((project) => project.id === nextProjectId)) return;
    setWorkspaceProjectId(nextProjectId);
    localStorage.setItem("orbit-workspace-project-id", nextProjectId);
    setDialog(null);
  }

  function updateProjects(nextProjects) {
    setProjects(nextProjects);
    if (!nextProjects.some((project) => project.id === workspaceProjectId)) {
      const nextProject = nextProjects.find((project) => project.code === "NSP") || nextProjects[0];
      const nextProjectId = nextProject?.id || "";
      setWorkspaceProjectId(nextProjectId);
      if (nextProjectId) localStorage.setItem("orbit-workspace-project-id", nextProjectId);
      else localStorage.removeItem("orbit-workspace-project-id");
    }
  }

  async function addStory(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = form.get("title");
    if (!title) return;
    const payload = {
      title: String(title),
      story_type: "Feature",
      priority: form.get("priority"),
      points: Number(form.get("points")) || 3,
      owner_initials: "SM",
    };
    setStoryCreateError("");
    try {
      const created = await createStory(payload);
      setStories((current) => [
        {
          ...created,
          id: created.key,
          type: created.story_type,
          owner: created.owner_initials,
          ai: created.ai_signal,
        },
        ...current,
      ]);
    } catch (error) {
      setStoryCreateError(error.message);
      return;
    }
    setDialog(null);
  }

  async function askPlanning(event) {
    event.preventDefault();
    const question = new FormData(event.currentTarget).get("question");
    setPlanningState({
      status: "loading",
      message: "Queueing contextual planning analysis...",
    });
    try {
      const result = await requestPlanning(question, {
        project_id: projects[0]?.id,
      });
      setPlanningState({
        status: result.status,
        message: result.answer,
        sources: result.sources || [],
      });
      if (result.response_id) {
        const poll = setInterval(async () => {
          const task = await getTaskStatus(result.response_id);
          if (["SUCCESS", "FAILURE", "REVOKED"].includes(task.status)) {
            clearInterval(poll);
            setPlanningState({
              status: task.status.toLowerCase(),
              message:
                task.result?.answer ||
                task.result?.message ||
                "Planning task completed.",
              sources: task.result?.sources || [],
            });
          }
        }, 2000);
        setTimeout(() => clearInterval(poll), 30000);
      }
    } catch {
      setPlanningState({
        status: "error",
        message: "The planning service could not be reached.",
      });
    }
  }

  return (
    <div className={`${styles.appShell} ${preferences.compact ? styles.compactMode : ""} ${preferences.reducedMotion ? styles.reducedMotion : ""}`}>
      <Sidebar
        config={config}
        activeItem={activeItem}
        onNavigate={(item) => {
          setActiveItem(item);
          setMobileSidebarOpen(false);
        }}
        onAction={setDialog}
        isAdmin={profile.role === "Admin"}
        workspaceName={projects.find((project) => project.id === workspaceProjectId)?.name}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onToggle={() => setSidebarCollapsed((current) => !current)}
        onClose={() => setMobileSidebarOpen(false)}
      />
      <main className={styles.main}>
        <header className={styles.topbar}>
          <div className={styles.headerStart}>
            <IconButton
              className={styles.mobileMenuButton}
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Icon name="menu" size={19} />
            </IconButton>
            <div className={styles.breadcrumb}>
              <span>{projects.find((project) => project.id === workspaceProjectId)?.name || config.project.name}</span>
              <b>/</b>
              <strong>{activeItem}</strong>
            </div>
          </div>
          <div className={styles.topActions}>
            <label className={styles.search}>
              <Icon name="search" size={16} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search stories"
                aria-label="Search stories"
              />
            </label>
            <IconButton
              className={styles.iconButton}
              onClick={() => setDialog("notifications")}
              aria-label="Notifications"
            >
              {currentSprint?.impediments?.some((item) => !item.resolved) && <span className={styles.notificationDot}></span>}◌
            </IconButton>
            <div className={styles.profile}>
              <span className={styles.profileAvatar}>
                {profile.user_name
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)}
              </span>
              <div className={styles.profileCopy}>
                <strong>{profile.user_name}</strong>
                <small>{profile.role}</small>
              </div>
              <Select
                className={styles.personaSelect}
                value={activePersona?.name || ""}
                onChange={(event) =>
                  setSelectedPersona(
                    personas.find(
                      (persona) => persona.name === event.target.value
                    )
                  )
                }
                variant="standard"
                inputProps={{ "aria-label": "Switch team member persona" }}
                disableUnderline
              >
                <MenuItem value="" disabled>
                  Switch member
                </MenuItem>
                {personas.map((persona) => (
                  <MenuItem value={persona.name} key={persona.name}>
                    {persona.name}
                  </MenuItem>
                ))}
              </Select>
              <Button
                className={styles.logoutButton}
                variant="text"
                onClick={logout}
              >
                Logout
              </Button>
            </div>
            <Button
              className={styles.newButton}
              variant="contained"
              startIcon={<Icon name="plus" size={16} />}
              onClick={() => setDialog("new")}
            >
              New
            </Button>
          </div>
        </header>
        {activeItem === "Backlog" ? (
          <BacklogPage
            key={workspaceProjectId}
            projects={projects}
            projectsLoading={projectsLoading}
            projectsError={projectsError}
            query={query}
            defaultProjectId={workspaceProjectId}
          />
        ) : activeItem === "Reports" ? (
          <ReportsPage
            key={workspaceProjectId}
            projects={projects}
            projectsLoading={projectsLoading}
            projectsError={projectsError}
            defaultProjectId={workspaceProjectId}
          />
        ) : activeItem === "Team management" && profile.role === "Admin" ? (
          <TeamManagement
            profile={profile}
            projects={projects}
            teams={teams}
            onRefresh={async () => setTeams(normalizeTeams(await getTeams()))}
          />
        ) : activeItem === "Requirements planner" ? (
          <RequirementsPlanner
            projects={projects}
            onStoriesAdded={(created) =>
              setStories((current) => [
                ...current,
                ...created.map((item) => ({
                  ...item,
                  id: item.key,
                  type: item.story_type,
                  owner: item.owner_initials,
                })),
              ])
            }
          />
        ) : activeItem === "Team" ? (
          teamsError ? (
            <p role="alert" className={styles.dataError}>{teamsError}</p>
          ) : (
            <TeamDirectory
              teams={teams}
              onMemberSelect={(name, members) =>
                setSelectedMember({ name, members })
              }
            />
          )
        ) : activeItem === "Sprints" ? (
          <ProjectSprintBrowser
            key={workspaceProjectId}
            projects={projects}
            projectsLoading={projectsLoading}
            query={query}
            projectsError={projectsError}
            teams={teams}
            teamsError={teamsError}
            isAdmin={profile.role === "Admin"}
            onProjectsChange={updateProjects}
            defaultProjectId={workspaceProjectId}
          />
        ) : activeItem === "Review" ||
          activeItem === "Retrospective" ||
          activeItem === "Impediments" ? (
          <ScrumCeremonyView activeItem={activeItem} projectId={workspaceProjectId} />
        ) : (
          <div className={styles.content}>
            <section className={styles.intro}>
              <div>
                <p className={styles.eyebrow}>
                  Good morning, {activePersona?.name || profile.user_name}{" "}
                  <span>✦</span>
                </p>
                <h1>
                  {activeItem === "Overview"
                    ? currentSprint?.name || config.project.sprint
                    : activeItem}
                </h1>
                <p className={styles.description}>
                  {config.project.description}
                </p>
              </div>
              <Button
                className={styles.planButton}
                variant="contained"
                color="secondary"
                startIcon={<Icon name="sparkles" size={16} />}
                onClick={() => setDialog("plan")}
              >
                Plan with AI
              </Button>
            </section>
            <section className={styles.sprintBar}>
              <div>
                <span className={styles.statusPill}>
                  <span></span> On track
                </span>
                <strong>{currentSprint?.name || config.project.sprint}</strong>
                <span className={styles.muted}>
                  {currentSprint
                    ? `${currentSprint.start_date} – ${currentSprint.end_date}`
                    : config.project.sprintDates}
                </span>
              </div>
              <div className={styles.sprintMeta}>
                <span>
                  <b>{completedStories.length}</b> / {sprintStories.length} stories complete
                </span>
                <span className={styles.divider}></span>
                <span>
                  <b>{completedPoints}</b> / {plannedPoints} points delivered
                </span>
              </div>
            </section>
            <section className={styles.metrics}>
              {sprintMetrics.map((metric) => (
                <MetricCard key={metric.label} metric={metric} />
              ))}
            </section>
            <section className={styles.gridTop}>
              <VelocityCard data={velocityHistory} loading={overviewReportLoading} />
              {overviewReportError ? (
                <p role="alert" className={styles.dataError}>{overviewReportError}</p>
              ) : (
                <SummaryCard
                  summary={overviewSummary}
                  onClick={() => setActiveItem("Reports")}
                />
              )}
            </section>
            <section className={styles.storySection}>
              <div className={styles.sectionHeading}>
                <div>
                  <p className={styles.eyebrow}>Current sprint</p>
                  <h2>
                    Stories in flight <span>{visibleStories.length}</span>
                  </h2>
                </div>
                <div className={styles.sectionActions}>
                  <div className={styles.priorityFilters} aria-label="Filter stories by priority">
                    {["High", "Medium", "Low"].map((priority) => (
                      <button
                        className={`${styles.filterPill} ${
                          filter === priority ? styles.filterPillActive : ""
                        }`}
                        type="button"
                        key={priority}
                        aria-pressed={filter === priority}
                        onClick={() =>
                          setFilter(filter === priority ? "All" : priority)
                        }
                      >
                        {priority}
                      </button>
                    ))}
                  </div>
                  <IconButton
                    className={styles.resetFilterButton}
                    onClick={() => {
                      setFilter("All");
                      setQuery("");
                    }}
                    aria-label="Reset story filters"
                    title="Reset filters"
                  >
                    <Icon name="rotate-ccw" size={16} />
                  </IconButton>
                  <IconButton
                    className={styles.moreButton}
                    onClick={() => setDialog("story-options")}
                    aria-label="More story options"
                  >
                    •••
                  </IconButton>
                </div>
              </div>
              {storiesError ? (
                <p role="alert" className={styles.dataError}>{storiesError}</p>
              ) : storiesLoading ? (
                <p role="status" className={styles.dataLoading}>Loading sprint stories…</p>
              ) : (
                <>
                  <StoryTable stories={overviewStories} />
                  {visibleStories.length > overviewStories.length && (
                    <div className={styles.storyPreviewFooter}>
                      <span>
                        Showing {overviewStories.length} of {visibleStories.length} matching stories
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveItem("Sprints")}
                        aria-label={`View all ${visibleStories.length} matching stories in Sprints`}
                      >
                        View all stories <Icon name="chevron-right" size={14} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}
        {dialog === "new" && (
          <ActionDialog
            title="Create a story"
            description="Add a new item to the current sprint backlog."
            onClose={() => setDialog(null)}
          >
            <form className={styles.dialogForm} onSubmit={addStory}>
              <label htmlFor="story-title">Story title</label>
              <input
                id="story-title"
                name="title"
                placeholder="What needs to be done?"
                autoFocus
                required
              />
              {storyCreateError && (
                <p role="alert" className={styles.dataError}>{storyCreateError}</p>
              )}
              <label htmlFor="story-priority">Priority</label>
              <select id="story-priority" name="priority" defaultValue="Medium">
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
              <label htmlFor="story-points">Story points</label>
              <input
                id="story-points"
                name="points"
                type="number"
                min="1"
                max="13"
                defaultValue="3"
              />
              <button className={styles.dialogPrimary} type="submit">
                <Icon name="plus" size={15} /> Add story
              </button>
            </form>
          </ActionDialog>
        )}
        {dialog === "plan" && (
          <ActionDialog
            title="Planning assistant"
            description="Ask a Scrum planning question. Answers are generated from indexed project evidence and include source references."
            onClose={() => {
              setDialog(null);
              setPlanningState(null);
            }}
          >
            <form className={styles.dialogForm} onSubmit={askPlanning}>
              <label htmlFor="planning-question">Planning question</label>
              <textarea
                id="planning-question"
                name="question"
                minLength="3"
                maxLength="2000"
                defaultValue="Which stories best fit the next sprint capacity?"
                required
              />
              <button className={styles.dialogPrimary} type="submit">
                <Icon name="sparkles" size={15} /> Queue analysis
              </button>
              {planningState && (
                <div role="status">
                  <p>
                    {planningState.status}: {planningState.message}
                  </p>
                  {planningState.sources?.length > 0 && (
                    <ul>
                      {planningState.sources.map((source, index) => (
                        <li key={`${source.title}-${index}`}>
                          [{index + 1}] {source.title}
                          {source.excerpt && ` — ${source.excerpt}`}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </form>
          </ActionDialog>
        )}
        {dialog === "story-options" && (
          <InfoDialog
            title="Story options"
            description="Use the search field or priority filter to narrow the current sprint stories. More backlog actions will connect to the API next."
            onClose={() => setDialog(null)}
          />
        )}
        {dialog === "workspace" && (
          <ActionDialog
            title="Choose workspace project"
            description="The selected project controls the default context for Overview, Backlog, Reports, and Sprints."
            onClose={() => setDialog(null)}
          >
            <form className={styles.dialogForm} onSubmit={changeWorkspace}>
              <label htmlFor="workspace-project">Project</label>
              <select id="workspace-project" name="project_id" defaultValue={workspaceProjectId}>
                {projects.map((project) => <option value={project.id} key={project.id}>{project.name} ({project.code})</option>)}
              </select>
              <button className={styles.dialogPrimary} type="submit">Use this project</button>
            </form>
          </ActionDialog>
        )}
        {dialog === "settings" && (
          <ActionDialog title="Display settings" description="These preferences are saved in this browser." onClose={() => setDialog(null)}>
            <div className={styles.dialogForm}>
              <label className={styles.preferenceOption}>
                <input type="checkbox" checked={preferences.compact} onChange={(event) => setPreferences((current) => ({ ...current, compact: event.target.checked }))} />
                Compact header
              </label>
              <label className={styles.preferenceOption}>
                <input type="checkbox" checked={preferences.reducedMotion} onChange={(event) => setPreferences((current) => ({ ...current, reducedMotion: event.target.checked }))} />
                Reduce interface animations
              </label>
            </div>
          </ActionDialog>
        )}
        {dialog === "user" && (
          <ActionDialog title={profile.user_name} description={`${profile.username} · ${profile.role}`} onClose={() => setDialog(null)}>
            <p className={styles.dataLoading}>This is the currently authenticated demo account.</p>
            <button type="button" className={styles.dialogPrimary} onClick={logout}>Log out</button>
          </ActionDialog>
        )}
        {dialog === "notifications" && (
          <ActionDialog title="Sprint alerts" description={currentSprint ? `Current project: ${currentSprint.project.name} · ${currentSprint.name}` : "Alerts from the current sprint."} onClose={() => setDialog(null)}>
            {currentSprint?.impediments?.filter((item) => !item.resolved).length ? (
              <div className={styles.alertList}>
                {currentSprint.impediments.filter((item) => !item.resolved).map((item) => <p key={item.id}><strong>Open blocker:</strong> {item.title}</p>)}
                <button type="button" className={styles.dialogPrimary} onClick={() => { setActiveItem("Impediments"); setDialog(null); }}>Review impediments</button>
              </div>
            ) : <p className={styles.dataLoading}>No unresolved impediments in the current sprint.</p>}
          </ActionDialog>
        )}
        {selectedMember && (
          <InfoDialog
            title={selectedMember.name}
            description={selectedMember.members
              .map((member) => `${member.role} · ${member.status}`)
              .join(" | ")}
            onClose={() => setSelectedMember(null)}
          />
        )}
      </main>
    </div>
  );
}

export default App;
