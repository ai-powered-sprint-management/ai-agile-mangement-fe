import { useState } from 'react'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import config from './data/appConfig.json'
import { apiRequest, setApiToken } from './data/api'
import Icon from './components/Icon'
import LoginPage from './features/auth/pages/LoginPage'
import PlanningDialog from './features/planning/PlanningDialog'
import RequirementsPlanner from './features/planning/RequirementsPlanner'
import RagDialog from './features/rag/RagDialog'
import Sidebar from './components/Sidebar'
import MetricCard from './components/MetricCard'
import VelocityCard from './components/VelocityCard'
import StoryTable from './components/StoryTable'
import SummaryCard from './components/SummaryCard'
import ActionDialog, { InfoDialog } from './components/ActionDialog'
import dialogStyles from './components/ActionDialog.module.css'
import ProjectSprintBrowser from './components/ProjectSprintBrowser'
import ScrumCeremonyView from './components/ScrumCeremonyView'
import BacklogPage from './features/backlog/BacklogPage'
import ReportsPage from './features/reports/ReportsPage'
import TeamDirectory from './features/team/TeamDirectory'
import TeamManagement from './features/team/TeamManagement'
import styles from './App.module.css'

function mapStory(story) {
  return {
    id: story.key,
    recordId: story.id,
    storyId: story.id,
    title: story.title,
    type: story.story_type,
    priority: story.priority,
    points: story.points,
    status: story.status,
    owner: story.owner_initials,
    ownerName: story.assignee?.name || '',
    ai: story.ai_signal || 'Not assessed',
    acceptanceCriteria: story.acceptance_criteria || '',
    assigned_member_id: story.assigned_member_id,
  }
}

function mapTeam(team) {
  return {
    ...team,
    color: /front/i.test(team.name) ? 'blue' : /back/i.test(team.name) ? 'orange' : /devops|platform/i.test(team.name) ? 'purple' : 'green',
    icon: /front/i.test(team.name) ? 'layout-dashboard' : /back/i.test(team.name) ? 'server' : /devops|platform/i.test(team.name) ? 'cloud-cog' : 'brain-circuit',
    members: team.members.map((member) => ({ ...member, status: member.status })),
  }
}

function formatSprintDates(sprint) {
  const format = (value) => new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: '2-digit',
  })
  const year = new Date(`${sprint.end_date}T00:00:00`).getFullYear()
  return `${format(sprint.start_date)} – ${format(sprint.end_date)}, ${year}`
}

function daysRemaining(endDate) {
  const end = new Date(`${endDate}T23:59:59`)
  return Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000))
}

function sprintTiming(sprint) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const start = new Date(`${sprint.start_date}T00:00:00`)
  const end = new Date(`${sprint.end_date}T23:59:59`)
  if (today < start) return `Starts in ${Math.ceil((start - today) / 86400000)} days`
  if (today > end) return `Ended ${Math.floor((today - end) / 86400000)} days ago`
  return `${daysRemaining(sprint.end_date)} days left`
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [accessToken, setAccessToken] = useState('')
  const [project, setProject] = useState(null)
  const [projects, setProjects] = useState([])
  const [user, setUser] = useState(null)
  const [sprint, setSprint] = useState(null)
  const [projectReport, setProjectReport] = useState(null)
  const [projectSprints, setProjectSprints] = useState([])
  const [backlog, setBacklog] = useState({ stories: [], total: 0 })
  const [backlogPage, setBacklogPage] = useState(0)
  const [backlogLoading] = useState(false)
  const [backlogError] = useState('')
  const [backlogRevision, setBacklogRevision] = useState(0)
  const [teams, setTeams] = useState([])
  const [activeItem, setActiveItem] = useState('Overview')
  const [query, setQuery] = useState('')
  const [dialog, setDialog] = useState(null)
  const [filter, setFilter] = useState('All')
  const [selectedMember, setSelectedMember] = useState(null)
  const [actionError, setActionError] = useState('')
  const [savingStory, setSavingStory] = useState(false)
  const [selectedStory, setSelectedStory] = useState(null)
  const [editingSprint, setEditingSprint] = useState(null)
  const [sprintFormMode, setSprintFormMode] = useState('')
  const [sprintError, setSprintError] = useState('')
  const [savingSprint, setSavingSprint] = useState(false)
  const [impedimentError, setImpedimentError] = useState('')
  async function loadProjectData(token, selectedProject) {
    const projectId = selectedProject.id
    const [currentSprint, report, sprintList, storyPage, allTeams] = await Promise.all([
      apiRequest(`${config.api.sprint}?project_id=${projectId}`, { token }),
      apiRequest(`/projects/${projectId}/reports`, { token }),
      apiRequest(`/projects/${projectId}/sprints`, { token }),
      apiRequest(`/projects/${projectId}/stories?offset=0&limit=50`, { token }),
      apiRequest('/teams', { token }),
    ])

    setProject(selectedProject)
    setSprint(currentSprint)
    setProjectReport(report)
    setProjectSprints(sprintList)
    setBacklogPage(0)
    setBacklog({ stories: storyPage.stories.map(mapStory), total: storyPage.total })
    setBacklogRevision((revision) => revision + 1)
    setTeams(allTeams.map(mapTeam))
  }

  async function handleLogin(session) {
    const token = session.access_token
    const [currentProject, availableProjects] = await Promise.all([
      apiRequest(config.api.project, { token }),
      apiRequest('/projects', { token }),
    ])
    await loadProjectData(token, currentProject)
    setApiToken(token)
    setProjects(availableProjects)
    setUser({ name: session.user_name, role: session.role })
    setAccessToken(token)
    setIsAuthenticated(true)
  }

  function handleLogout() {
    setApiToken('')
    setIsAuthenticated(false)
    setAccessToken('')
    setUser(null)
    setProject(null)
    setProjects([])
    setSprint(null)
    setProjectReport(null)
    setProjectSprints([])
    setBacklog({ stories: [], total: 0 })
    setTeams([])
    setDialog(null)
    setSelectedStory(null)
    setSelectedMember(null)
    setActiveItem('Overview')
    setQuery('')
    setFilter('All')
  }

  async function handlePlannedStoriesSaved(plannedProjectId) {
    const plannedProject = projects.find((item) => item.id === plannedProjectId)
    if (!plannedProject) {
      throw new Error('The project associated with this plan is no longer available.')
    }
    await loadProjectData(accessToken, plannedProject)
    setDialog(null)
    setActiveItem('Backlog')
  }

  async function refreshProjectDataAfterBacklogChange(updatedProjectId) {
    if (updatedProjectId === project.id) {
      await loadProjectData(accessToken, project)
    }
  }

  function handleProjectCreated(setup) {
    setProjects((current) => [...current.filter((item) => item.id !== setup.project.id), setup.project])
    setTeams((current) => [...current.filter((item) => item.id !== setup.team.id), mapTeam(setup.team)])
  }

  async function switchProject(nextProject) {
    if (nextProject.id === project.id) {
      setDialog(null)
      return
    }
    try {
      await loadProjectData(accessToken, nextProject)
      setActiveItem('Overview')
      setQuery('')
      setFilter('All')
      setDialog(null)
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function addStory(event) {
    event.preventDefault()
    setActionError('')
    setSavingStory(true)
    const form = new FormData(event.currentTarget)
    try {
      await apiRequest(config.api.stories, {
        method: 'POST',
        token: accessToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: project.id,
          sprint_id: sprint.id,
          title: form.get('title'),
          story_type: 'Feature',
          priority: form.get('priority'),
          points: Number(form.get('points')) || 3,
          acceptance_criteria: form.get('criteria') || '',
        }),
      })
      await loadProjectData(accessToken, project)
      setDialog(null)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSavingStory(false)
    }
  }

  async function saveStory(event) {
    event.preventDefault()
    setActionError('')
    setSavingStory(true)
    const form = new FormData(event.currentTarget)
    try {
      await apiRequest(`/stories/${selectedStory.recordId}`, {
        method: 'PUT',
        token: accessToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.get('title'),
          story_type: form.get('type'),
          priority: form.get('priority'),
          points: Number(form.get('points')),
          status: form.get('status'),
          acceptance_criteria: form.get('criteria'),
        }),
      })
      await loadProjectData(accessToken, project)
      setSelectedStory(null)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setSavingStory(false)
    }
  }

  async function saveSprint(event) {
    event.preventDefault()
    setSprintError('')
    setSavingSprint(true)
    const form = new FormData(event.currentTarget)
    const payload = {
      name: form.get('name'),
      start_date: form.get('start_date'),
      end_date: form.get('end_date'),
      capacity_points: Number(form.get('capacity_points')),
      goal: form.get('goal'),
    }
    try {
      const endpoint = sprintFormMode === 'create'
        ? `/projects/${project.id}/sprints`
        : `/sprints/${editingSprint.id}`
      const updatedSprint = await apiRequest(endpoint, {
        method: sprintFormMode === 'create' ? 'POST' : 'PUT',
        token: accessToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sprintFormMode === 'create' ? { ...payload, project_id: project.id } : payload),
      })
      await loadProjectData(accessToken, project)
      if (sprintFormMode !== 'create') setSprint(updatedSprint)
      setSprintFormMode('')
      setEditingSprint(null)
    } catch (error) {
      setSprintError(error.message)
    } finally {
      setSavingSprint(false)
    }
  }

  async function selectSprint(sprintId) {
    try {
      const selected = await apiRequest(`/sprints/${sprintId}`, { token: accessToken })
      setSprint(selected)
      setActiveItem('Overview')
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function updateImpediment(impedimentId, resolved) {
    setImpedimentError('')
    try {
      const updatedSprint = await apiRequest(`/impediments/${impedimentId}`, {
        method: 'PUT',
        token: accessToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolved }),
      })
      const freshSprint = await apiRequest(`${config.api.sprint}?project_id=${project.id}`, { token: accessToken })
      setSprint(freshSprint)
      return updatedSprint
    } catch (error) {
      setImpedimentError(error.message)
      return null
    }
  }

  async function createImpediment(event) {
    event.preventDefault()
    setImpedimentError('')
    const form = new FormData(event.currentTarget)
    try {
      await apiRequest(`/sprints/${sprint.id}/impediments`, {
        method: 'POST',
        token: accessToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: form.get('title'), description: form.get('description') }),
      })
      setSprint(await apiRequest(`${config.api.sprint}?project_id=${project.id}`, { token: accessToken }))
      event.currentTarget.reset()
    } catch (error) {
      setImpedimentError(error.message)
    }
  }

  if (!isAuthenticated) {
    return <LoginPage config={config} onLogin={handleLogin} />
  }

  const sprintStories = (sprint?.stories || []).map(mapStory)
  const completedStories = sprintStories.filter((story) => story.status === 'Done')
  const openStories = sprintStories.filter((story) => story.status !== 'Done')
  const plannedPoints = sprintStories.reduce((total, story) => total + story.points, 0)
  const deliveredPoints = completedStories.reduce((total, story) => total + story.points, 0)
  const capacityPoints = sprint?.capacity_points || 0
  const unresolvedImpediments = (sprint?.impediments || []).filter((item) => !item.resolved)
  const overCapacity = plannedPoints > capacityPoints
  const sprintIsLate = new Date(`${sprint.end_date}T23:59:59`) < new Date() && openStories.length > 0
  const sprintIsComplete = sprintStories.length > 0 && openStories.length === 0
  const risk = (overCapacity && !sprintIsComplete) || unresolvedImpediments.length > 0 || sprintIsLate
  const progress = sprintStories.length
    ? Math.round((completedStories.length / sprintStories.length) * 100)
    : 0
  const capacityPercent = capacityPoints ? Math.round((plannedPoints / capacityPoints) * 100) : 0
  const currentSprint = sprint ? {
    ...project,
    sprint: sprint.name,
    sprintDates: formatSprintDates(sprint),
    daysRemaining: daysRemaining(sprint.end_date),
    planned: plannedPoints,
    completed: deliveredPoints,
    capacity: capacityPoints,
  } : null
  const metrics = [
    {
      label: 'Sprint progress',
      value: `${progress}%`,
      detail: `${completedStories.length} of ${sprintStories.length} stories complete`,
      tone: 'mint',
      icon: 'circle-check',
    },
    {
      label: 'Team capacity',
      value: `${capacityPercent}%`,
      detail: `${plannedPoints} of ${capacityPoints} points planned`,
      tone: 'blue',
      icon: 'battery-medium',
    },
    {
      label: 'Delivery confidence',
      value: sprintIsComplete && !unresolvedImpediments.length
        ? 'Delivered'
        : risk ? 'At risk' : 'On track',
      detail: unresolvedImpediments.length
        ? `${unresolvedImpediments.length} unresolved impediment(s)`
        : sprintIsLate
          ? `${openStories.length} unfinished stories after sprint end`
          : sprintIsComplete
            ? overCapacity
              ? `All stories delivered; ${plannedPoints - capacityPoints} points over capacity`
              : `All ${completedStories.length} stories delivered`
            : overCapacity
              ? `${plannedPoints - capacityPoints} points over capacity`
              : `${Math.max(capacityPoints - plannedPoints, 0)} capacity points available`,
      tone: risk ? 'yellow' : 'mint',
      icon: 'sparkles',
    },
  ]
  const summaryDetail = unresolvedImpediments.length
    ? `${unresolvedImpediments.length} unresolved impediment(s) need attention.`
    : sprintIsLate
      ? `${openStories.length} stories remain unfinished after the sprint end date.`
      : overCapacity
        ? sprintIsComplete
          ? `All stories were delivered, though planned work exceeded team capacity by ${plannedPoints - capacityPoints} points.`
          : `Planned work exceeds team capacity by ${plannedPoints - capacityPoints} points.`
        : `${Math.max(capacityPoints - plannedPoints, 0)} capacity points remain available.`
  const summary = {
    title: sprintIsComplete && !unresolvedImpediments.length
      ? 'Sprint delivered successfully'
      : risk ? 'Sprint risks need attention' : 'Sprint is within team capacity',
    body: `${completedStories.length} of ${sprintStories.length} stories are complete (${deliveredPoints} of ${plannedPoints} points delivered). ${summaryDetail}`,
    signals: [
      { label: 'Stories complete', value: `${completedStories.length} / ${sprintStories.length}` },
      { label: 'Open impediments', value: String(unresolvedImpediments.length) },
    ],
  }
  const velocity = [...(projectReport?.recent_sprints || [])]
    .reverse()
    .slice(-5)
    .map((item) => ({ label: item.name.replace('Sprint ', 'S'), value: item.completed_points }))
  const velocityLast = velocity[velocity.length - 1]?.value || 0
  const velocityPrevious = velocity[velocity.length - 2]?.value || 0
  const velocityTrend = velocityPrevious
    ? Math.round(((velocityLast - velocityPrevious) / velocityPrevious) * 100)
    : 0
  const navigation = config.navigation.map((item) => ({
    ...item,
    count: item.label === 'Backlog'
      ? projectReport?.total_stories ?? item.count
      : item.label === 'Sprints'
        ? projectSprints.length
        : undefined,
  }))
  const storiesForView = (activeItem === 'Backlog' ? backlog.stories : openStories)
    .filter((story) => (filter === 'All' || story.priority === filter)
      && (story.title.toLowerCase().includes(query.toLowerCase())
        || story.id.toLowerCase().includes(query.toLowerCase())))
  const overviewStories = storiesForView.slice(0, 8)
  const backlogPageCount = Math.max(1, Math.ceil(backlog.total / 50))
  const featurePage = activeItem === 'Backlog'
    ? <BacklogPage key={backlogRevision} projects={projects} projectsLoading={false} projectsError="" query={query} defaultProjectId={project.id} members={teams.filter((team) => team.project_id === project.id).flatMap((team) => team.members)} onProjectDataChanged={refreshProjectDataAfterBacklogChange} onStorySelect={setSelectedStory} />
    : activeItem === 'Reports'
      ? <ReportsPage projects={projects} projectsLoading={false} projectsError="" defaultProjectId={project.id} />
      : activeItem === 'Sprints'
        ? <ProjectSprintBrowser key={project.id} projects={projects} projectsLoading={false} projectsError="" teams={teams} teamsError="" query={query} isAdmin={user.role === 'Admin'} onTeamsChange={(nextTeams) => setTeams(nextTeams.map(mapTeam))} onProjectsChange={(nextProjects) => {
          setProjects(nextProjects)
          if (!nextProjects.some((item) => item.id === project.id) && nextProjects[0]) {
            switchProject(nextProjects[0])
          }
        }} defaultProjectId={project.id} />
        : activeItem === 'Requirements planner'
          ? <RequirementsPlanner projects={projects} teams={teams} isAdmin={user.role === 'Admin'} onProjectCreated={handleProjectCreated} onStoriesAdded={handlePlannedStoriesSaved} />
          : ['Review', 'Retrospective', 'Impediments'].includes(activeItem)
            ? <ScrumCeremonyView activeItem={activeItem} projectId={project.id} />
            : activeItem === 'Team management' && user.role === 'Admin'
              ? <TeamManagement profile={user} projects={projects} teams={teams} onRefresh={() => loadProjectData(accessToken, project)} />
              : null

  return <div className={styles.appShell}>
    <Sidebar config={{ ...config, project, navigation }} user={user} activeItem={activeItem} onNavigate={setActiveItem} onAction={setDialog} />
    <main className={styles.main}>
      <header className={styles.topbar}>
        <div className={styles.breadcrumb}><span>{project.name}</span><b>/</b><strong>{activeItem}</strong></div>
        <div className={styles.topActions}>
          <label className={styles.search}><Icon name="search" size={16} /><input value={query} onChange={(event) => { setQuery(event.target.value); if (activeItem === 'Backlog') setBacklogPage(0) }} placeholder="Search stories" aria-label="Search stories" /></label>
          <IconButton className={styles.iconButton} onClick={() => { setImpedimentError(''); setDialog('notifications') }} aria-label="Sprint impediments">{unresolvedImpediments.length > 0 && <span className={styles.notificationDot}></span>}◌</IconButton>
          <Button className={styles.newButton} variant="contained" startIcon={<Icon name="plus" size={16} />} onClick={() => { setActionError(''); setDialog('new') }}>New</Button>
          <div className={styles.profile}>
            <span className={styles.profileIcon}><Icon name="user-round" size={17} /></span>
            <span className={styles.profileCopy}><strong>{user.name}</strong><small>{user.role}</small></span>
            <button className={styles.logoutButton} type="button" onClick={handleLogout} aria-label="Log out">
              <Icon name="log-out" size={15} /><span>Log out</span>
            </button>
          </div>
        </div>
      </header>
      {featurePage || (activeItem === 'Team' ? <TeamDirectory teams={teams.filter((team) => team.project_id === project.id)} projectName={project.name} onMemberSelect={(name, members) => setSelectedMember({ name, members })} />
        : activeItem === 'Overview' ? <div className={styles.content}>
          <section className={styles.intro}>
            <div><p className={styles.eyebrow}>Good morning, {user.name.split(' ')[0]} <span>✦</span></p><h1>{sprint.name}</h1><p className={styles.description}>{project.description}</p></div>
            <Button className={styles.planButton} variant="contained" color="secondary" startIcon={<Icon name="sparkles" size={16} />} onClick={() => setDialog('plan')}>Plan with AI</Button>
          </section>
          <section className={styles.sprintBar}>
            <div><span className={`${styles.statusPill} ${risk ? styles.statusRisk : ''}`}><span></span>{sprintIsComplete && !unresolvedImpediments.length ? 'Delivered' : risk ? 'At risk' : 'On track'}</span><strong>{sprint.name}</strong><span className={styles.muted}>{currentSprint.sprintDates}</span></div>
            <div className={styles.sprintMeta}><span><b>{sprintTiming(sprint)}</b></span><span className={styles.divider}></span><span><b>{deliveredPoints}</b> / {plannedPoints} points delivered</span></div>
          </section>
          <section className={styles.metrics}>{metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}</section>
          <section className={styles.gridTop}><VelocityCard data={velocity} trend={velocityTrend} /><SummaryCard summary={summary} sprint={currentSprint} /></section>
          <section className={styles.storySection}>
            <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>Current sprint</p><h2>Stories in flight <span>{openStories.length}</span></h2></div>
              <div className={styles.sectionActions}><Button className={styles.filterButton} variant="outlined" onClick={() => setActiveItem('Backlog')}>View project backlog →</Button></div>
            </div>
            <StoryTable stories={overviewStories} onStorySelect={setSelectedStory} />
          </section>
        </div>
        : activeItem === 'Backlog' ? <div className={styles.content}>
          <section className={styles.intro}><div><p className={styles.eyebrow}>Project work</p><h1>Backlog</h1><p className={styles.description}>{backlog.total} persisted stories in {project.name}.</p></div></section>
          <section className={styles.storySection}><div className={styles.sectionHeading}><div><p className={styles.eyebrow}>Project backlog</p><h2>Stories <span>{backlog.total}</span></h2></div>
            <label className={styles.priorityFilter}>Priority<select value={filter} onChange={(event) => { setBacklogPage(0); setFilter(event.target.value) }}><option>All</option><option>High</option><option>Medium</option><option>Low</option></select></label>
          </div>
          {backlogError && <p className={styles.formError} role="alert">{backlogError}</p>}
          {backlogLoading && <p className={styles.description}>Loading stories…</p>}
          <StoryTable stories={backlog.stories} onStorySelect={setSelectedStory} />
          <div className={styles.pagination}><span>{backlog.total ? `${Math.floor(backlogPage / 50) + 1} of ${backlogPageCount} pages · ${backlog.total} stories` : 'No stories found'}</span><div><Button disabled={backlogLoading || backlogPage === 0} onClick={() => setBacklogPage((page) => Math.max(0, page - 50))}>Previous</Button><Button disabled={backlogLoading || backlogPage + 50 >= backlog.total} onClick={() => setBacklogPage((page) => page + 50)}>Next</Button></div></div>
          </section>
        </div>
        : activeItem === 'Sprints' ? <div className={styles.content}>
          <section className={styles.intro}><div><p className={styles.eyebrow}>Iterations</p><h1>Sprints</h1><p className={styles.description}>{projectSprints.length} sprint records in {project.name}.</p></div><Button className={styles.planButton} variant="contained" onClick={() => { setSprintFormMode('create'); setEditingSprint(null); setSprintError('') }}>Create sprint</Button></section>
          <section className={styles.sprintList}>{[...projectSprints].sort((a, b) => b.start_date.localeCompare(a.start_date)).map((item) => {
            const report = projectReport.recent_sprints.find((entry) => entry.id === item.id)
            return <article className={styles.sprintCard} key={item.id}>
              <div><p className={styles.eyebrow}>{formatSprintDates(item)}</p><h2>{item.name}</h2><p>{item.goal}</p></div>
              <div><strong>{report ? `${report.completed_points} / ${report.planned_points}` : 'Details unavailable'}</strong><small>{report ? 'points delivered' : 'outside the report summary'} · {item.capacity_points} capacity</small>
                <div className={styles.sprintActions}><Button onClick={() => selectSprint(item.id)}>Open sprint</Button><Button onClick={() => { setEditingSprint(item); setSprintFormMode('edit'); setSprintError('') }}>Edit</Button></div>
              </div>
            </article>
          })}</section>
        </div>
        : <div className={styles.content}>
          <section className={styles.intro}><div><p className={styles.eyebrow}>Project delivery</p><h1>Reports</h1><p className={styles.description}>Live totals and status breakdown for {project.name}.</p></div></section>
          <section className={styles.metrics}>{[
            { label: 'Total stories', value: projectReport.total_stories, detail: `${projectReport.assigned_stories} assigned`, tone: 'blue', icon: 'layers' },
            { label: 'Planned points', value: projectReport.planned_points, detail: 'Across all project stories', tone: 'mint', icon: 'gauge' },
            { label: 'Completed points', value: projectReport.completed_points, detail: `${projectReport.planned_points ? Math.round(projectReport.completed_points / projectReport.planned_points * 100) : 0}% of planned points`, tone: 'yellow', icon: 'circle-check' },
          ].map((metric) => <MetricCard key={metric.label} metric={metric} />)}</section>
          <section className={styles.gridTop}><VelocityCard data={velocity} trend={velocityTrend} /><article className={styles.reportCard}><h2>Story status</h2>{projectReport.statuses.map((item) => <p key={item.label}><span>{item.label}</span><strong>{item.count}</strong></p>)}</article></section>
        </div>)}
      {dialog === 'new' && <ActionDialog className={dialogStyles.wideDialog} title="Create a story" description="Add a story to the active sprint. It will be saved to the project database." onClose={() => setDialog(null)}>
        <form className={`${styles.dialogForm} ${styles.compactStoryForm}`} onSubmit={addStory}>
          <div className={`${styles.dialogField} ${styles.dialogFieldFull}`}><label htmlFor="story-title">Story title</label><input id="story-title" name="title" placeholder="What needs to be done?" autoFocus required /></div>
          <div className={styles.dialogField}><label htmlFor="story-priority">Priority</label><select id="story-priority" name="priority" defaultValue="Medium"><option>High</option><option>Medium</option><option>Low</option></select></div>
          <div className={styles.dialogField}><label htmlFor="story-points">Story points</label><input id="story-points" name="points" type="number" min="1" max="13" defaultValue="3" /></div>
          <div className={`${styles.dialogField} ${styles.dialogFieldFull}`}><label htmlFor="story-criteria">Acceptance criteria (optional)</label><textarea id="story-criteria" name="criteria" rows="2" placeholder="How will the team verify this story is done?" /></div>
          {actionError && <p className={`${styles.formError} ${styles.dialogFieldFull}`} role="alert">{actionError}</p>}
          <button className={`${styles.dialogPrimary} ${styles.dialogFieldFull}`} type="submit" disabled={savingStory}><Icon name="plus" size={15} />{savingStory ? 'Saving…' : 'Add story'}</button>
        </form>
      </ActionDialog>}
      {selectedStory && <ActionDialog className={dialogStyles.wideDialog} title={`Edit ${selectedStory.id}`} description="Changes are saved to the project database." onClose={() => { setSelectedStory(null); setActionError('') }}>
        <form className={`${styles.dialogForm} ${styles.compactStoryForm}`} onSubmit={saveStory}>
          <div className={styles.dialogField}><label htmlFor="edit-story-title">Story title</label><input id="edit-story-title" name="title" defaultValue={selectedStory.title} minLength="3" maxLength="240" required /></div>
          <div className={styles.dialogField}><label htmlFor="edit-story-type">Type</label><input id="edit-story-type" name="type" defaultValue={selectedStory.type} minLength="2" maxLength="50" required /></div>
          <div className={styles.dialogField}><label htmlFor="edit-story-priority">Priority</label><select id="edit-story-priority" name="priority" defaultValue={selectedStory.priority}><option>High</option><option>Medium</option><option>Low</option></select></div>
          <div className={styles.dialogField}><label htmlFor="edit-story-points">Story points</label><input id="edit-story-points" name="points" type="number" min="1" max="13" defaultValue={selectedStory.points} required /></div>
          <div className={styles.dialogField}><label htmlFor="edit-story-status">Status</label><select id="edit-story-status" name="status" defaultValue={selectedStory.status}><option>To do</option><option>In progress</option><option>In review</option><option>Done</option></select></div>
          <div className={`${styles.dialogField} ${styles.dialogFieldFull}`}><label htmlFor="edit-story-criteria">Acceptance criteria</label><textarea id="edit-story-criteria" name="criteria" rows="2" defaultValue={selectedStory.acceptanceCriteria || ''} /></div>
          {actionError && <p className={`${styles.formError} ${styles.dialogFieldFull}`} role="alert">{actionError}</p>}
          <button className={`${styles.dialogPrimary} ${styles.dialogFieldFull}`} type="submit" disabled={savingStory}>{savingStory ? 'Saving…' : 'Save story'}</button>
        </form>
      </ActionDialog>}
      {sprintFormMode && <ActionDialog title={sprintFormMode === 'create' ? 'Create a sprint' : `Edit ${editingSprint.name}`} description="Sprint details are stored in the project database." onClose={() => { setSprintFormMode(''); setEditingSprint(null); setSprintError('') }}>
        <form className={styles.dialogForm} onSubmit={saveSprint}>
          <label htmlFor="sprint-name">Sprint name</label><input id="sprint-name" name="name" defaultValue={editingSprint?.name || ''} minLength="2" maxLength="80" required />
          <label htmlFor="sprint-start">Start date</label><input id="sprint-start" name="start_date" type="date" defaultValue={editingSprint?.start_date || ''} required />
          <label htmlFor="sprint-end">End date</label><input id="sprint-end" name="end_date" type="date" defaultValue={editingSprint?.end_date || ''} required />
          <label htmlFor="sprint-capacity">Capacity points</label><input id="sprint-capacity" name="capacity_points" type="number" min="0" max="5000" defaultValue={editingSprint?.capacity_points ?? 42} required />
          <label htmlFor="sprint-goal">Sprint goal</label><textarea id="sprint-goal" name="goal" rows="3" maxLength="240" defaultValue={editingSprint?.goal || ''} required />
          {sprintError && <p className={styles.formError} role="alert">{sprintError}</p>}
          <button className={styles.dialogPrimary} type="submit" disabled={savingSprint}>{savingSprint ? 'Saving…' : sprintFormMode === 'create' ? 'Create sprint' : 'Save sprint'}</button>
        </form>
      </ActionDialog>}
      {dialog === 'plan' && <PlanningDialog token={accessToken} projectId={project.id} onClose={() => setDialog(null)} onSaved={handlePlannedStoriesSaved} />}
      {dialog === 'rag' && <RagDialog token={accessToken} projectId={project.id} onClose={() => setDialog(null)} />}
      {dialog === 'workspace' && <ActionDialog title="Switch project" description="Choose a project available to your account." onClose={() => { setDialog(null); setActionError('') }}>
        <div className={styles.projectChoices}>{projects.map((item) => <button key={item.id} type="button" className={styles.projectChoice} onClick={() => switchProject(item)}><strong>{item.name}</strong><small>{item.code}{item.id === project.id ? ' · Current project' : ''}</small></button>)}</div>
        {actionError && <p className={styles.formError} role="alert">{actionError}</p>}
      </ActionDialog>}
      {dialog === 'notifications' && <ActionDialog title="Sprint impediments" description="Track and resolve blockers affecting the selected sprint." onClose={() => setDialog(null)}>
        <div className={styles.impediments}>{sprint.impediments.map((item) => <article key={item.id}><div><strong>{item.title}</strong><p>{item.description || 'No description provided.'}</p><small>{item.resolved ? 'Resolved' : 'Open'}</small></div><Button onClick={() => updateImpediment(item.id, !item.resolved)}>{item.resolved ? 'Reopen' : 'Resolve'}</Button></article>)}</div>
        {sprint.impediments.length === 0 && <p className={styles.description}>No impediments have been recorded for this sprint.</p>}
        <form className={styles.dialogForm} onSubmit={createImpediment}><label htmlFor="impediment-title">Add impediment</label><input id="impediment-title" name="title" minLength="2" maxLength="240" required placeholder="What is blocking the team?" /><label htmlFor="impediment-description">Details</label><textarea id="impediment-description" name="description" rows="2" maxLength="2000" /><button className={styles.dialogPrimary} type="submit">Add impediment</button></form>
        {impedimentError && <p className={styles.formError} role="alert">{impedimentError}</p>}
      </ActionDialog>}
      {dialog === 'settings' && <InfoDialog title="Workspace settings" description="Project configuration is managed through the project and sprint APIs. Settings not yet exposed here are not modified by this screen." onClose={() => setDialog(null)} />}
      {dialog === 'user' && <InfoDialog title={user.name} description={`Signed in as ${user.role}. Your session is authenticated by the Orbit API.`} onClose={() => setDialog(null)} />}
      {selectedMember && <ActionDialog title={selectedMember.name} description="Team members and their current availability." onClose={() => setSelectedMember(null)}>
        <div className={styles.teamInfoList}>
          {selectedMember.members.map((member) => <article className={styles.teamInfoMember} key={member.id || member.name}>
            <span className={styles.teamInfoAvatar}>{member.initials}</span>
            <span className={styles.teamInfoCopy}><strong>{member.name}</strong><small>{member.role}</small></span>
            <span className={`${styles.teamInfoStatus} ${member.status === 'Available' ? styles.teamInfoAvailable : styles.teamInfoBusy}`}>
              <i />{member.status}
            </span>
          </article>)}
          {selectedMember.members.length === 0 && <p className={styles.teamInfoEmpty}>No members are currently assigned to this team.</p>}
        </div>
      </ActionDialog>}
    </main>
  </div>
}

export default App
