import { useEffect, useState } from 'react'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import config from './data/appConfig.json'
import Icon from './components/Icon'
import LoginPage from './features/auth/pages/LoginPage'
import Sidebar from './components/Sidebar'
import MetricCard from './components/MetricCard'
import VelocityCard from './components/VelocityCard'
import StoryTable from './components/StoryTable'
import SummaryCard from './components/SummaryCard'
import ActionDialog, { InfoDialog } from './components/ActionDialog'
import TeamDirectory from './features/team/TeamDirectory'
import TeamManagement from './features/team/TeamManagement'
import ScrumCeremonyView from './components/ScrumCeremonyView'
import { createStory, getProjects, getStories, getTaskStatus, getTeams, requestPlanning } from './data/api'
import styles from './App.module.css'

function normalizeTeams(items) {
  return items.map((team) => ({ ...team, shortName: team.short_name, icon: team.short_name === 'DevOps' ? 'cloud-cog' : team.short_name === 'AI / ML' ? 'brain-circuit' : team.short_name === 'Backend' ? 'server' : 'layout-dashboard', color: team.short_name === 'DevOps' ? 'purple' : team.short_name === 'AI / ML' ? 'green' : team.short_name === 'Backend' ? 'orange' : 'blue', members: team.members.map((member) => ({ ...member, status: member.status === 'sprint' ? 'In a sprint' : member.status })) }))
}

function App() {
  const [profile, setProfile] = useState(() => {
    try { return JSON.parse(localStorage.getItem('orbit-profile')) } catch { return null }
  })
  const [activeItem, setActiveItem] = useState('Overview')
  const [query, setQuery] = useState('')
  const [stories, setStories] = useState(config.stories)
  const [teams, setTeams] = useState(config.teams)
  const [projects, setProjects] = useState([])
  const [dialog, setDialog] = useState(null)
  const [filter, setFilter] = useState('All')
  const [selectedPersona, setSelectedPersona] = useState(null)
  const [selectedMember, setSelectedMember] = useState(null)
  const [planningState, setPlanningState] = useState(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const isAuthenticated = Boolean(profile)
  const personas = teams.flatMap((team) => team.members.map((member) => ({ ...member, teamName: team.name, teamColor: team.color })))
  const activePersona = selectedPersona || personas[0]
  const visibleStories = stories.filter((story) => (filter === 'All' || story.priority === filter) && (story.title.toLowerCase().includes(query.toLowerCase()) || story.id.toLowerCase().includes(query.toLowerCase())))

  useEffect(() => {
    if (!isAuthenticated) return
    getStories().then((items) => setStories(items.map((item) => ({ ...item, id: item.key, type: item.story_type, owner: item.owner_initials })))).catch(() => {})
    getTeams().then((items) => setTeams(normalizeTeams(items))).catch(() => {})
    getProjects().then(setProjects).catch(() => {})
  }, [isAuthenticated])

  useEffect(() => {
    function handleAuthExpired() {
      setProfile(null)
      setSelectedPersona(null)
    }
    window.addEventListener('orbit-auth-expired', handleAuthExpired)
    return () => window.removeEventListener('orbit-auth-expired', handleAuthExpired)
  }, [])

  if (!isAuthenticated) {
    return <LoginPage config={config} onLogin={(nextProfile) => { localStorage.setItem('orbit-profile', JSON.stringify(nextProfile)); setProfile(nextProfile) }} />
  }

  function logout() {
    localStorage.removeItem('orbit-profile')
    setProfile(null)
    setSelectedPersona(null)
  }

  async function addStory(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const title = form.get('title')
    if (!title) return
    const payload = { title, story_type: 'Feature', priority: form.get('priority'), points: Number(form.get('points')) || 3, owner_initials: 'SM' }
    try {
      const created = await createStory(payload)
      setStories((current) => [{ ...created, id: created.key, type: created.story_type, owner: created.owner_initials }, ...current])
    } catch {
      setStories((current) => [{ id: `NSP-${250 + current.length}`, title, type: 'Feature', priority: form.get('priority'), points: Number(form.get('points')) || 3, status: 'To do', owner: 'SM', ai: 'Needs review' }, ...current])
    }
    setDialog(null)
  }

  async function askPlanning(event) {
    event.preventDefault()
    const question = new FormData(event.currentTarget).get('question')
    setPlanningState({ status: 'loading', message: 'Queueing contextual planning analysis...' })
    try {
      const result = await requestPlanning(question)
      setPlanningState({ status: result.status, message: result.answer })
      if (result.response_id) {
        const poll = setInterval(async () => {
          const task = await getTaskStatus(result.response_id)
          if (['SUCCESS', 'FAILURE', 'REVOKED'].includes(task.status)) {
            clearInterval(poll)
            setPlanningState({ status: task.status.toLowerCase(), message: task.result?.message || 'Planning task completed.' })
          }
        }, 2000)
        setTimeout(() => clearInterval(poll), 30000)
      }
    } catch {
      setPlanningState({ status: 'error', message: 'The planning service could not be reached.' })
    }
  }

  return <div className={styles.appShell}>
    <Sidebar config={config} activeItem={activeItem} onNavigate={(item) => { setActiveItem(item); setMobileSidebarOpen(false) }} onAction={setDialog} isAdmin={profile.role === 'Admin'} collapsed={sidebarCollapsed} mobileOpen={mobileSidebarOpen} onToggle={() => setSidebarCollapsed((current) => !current)} onClose={() => setMobileSidebarOpen(false)} />
    <main className={styles.main}>
      <header className={styles.topbar}><div className={styles.headerStart}><IconButton className={styles.mobileMenuButton} onClick={() => setMobileSidebarOpen(true)} aria-label="Open navigation"><Icon name="menu" size={19} /></IconButton><div className={styles.breadcrumb}><span>{config.project.name}</span><b>/</b><strong>{activeItem}</strong></div></div><div className={styles.topActions}><label className={styles.search}><Icon name="search" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories" aria-label="Search stories" /></label><IconButton className={styles.iconButton} onClick={() => setDialog('notifications')} aria-label="Notifications"><span className={styles.notificationDot}></span>◌</IconButton><div className={styles.profile}><span className={styles.profileAvatar}>{profile.user_name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span><div className={styles.profileCopy}><strong>{profile.user_name}</strong><small>{profile.role}</small></div><Select className={styles.personaSelect} value={activePersona?.name || ''} onChange={(event) => setSelectedPersona(personas.find((persona) => persona.name === event.target.value))} variant="standard" inputProps={{ 'aria-label': 'Switch team member persona' }} disableUnderline><MenuItem value="" disabled>Switch member</MenuItem>{personas.map((persona) => <MenuItem value={persona.name} key={persona.name}>{persona.name}</MenuItem>)}</Select><Button className={styles.logoutButton} variant="text" onClick={logout}>Logout</Button></div><Button className={styles.newButton} variant="contained" startIcon={<Icon name="plus" size={16} />} onClick={() => setDialog('new')}>New</Button></div></header>
      {activeItem === 'Team management' && profile.role === 'Admin' ? <TeamManagement profile={profile} projects={projects} teams={teams} onRefresh={async () => setTeams(normalizeTeams(await getTeams()))} /> : activeItem === 'Team' ? <TeamDirectory teams={teams} onMemberSelect={(name, members) => setSelectedMember({ name, members })} /> : activeItem === 'Review' || activeItem === 'Retrospective' || activeItem === 'Impediments' ? <ScrumCeremonyView activeItem={activeItem} /> : <div className={styles.content}>
        <section className={styles.intro}><div><p className={styles.eyebrow}>Good morning, {activePersona?.name || profile.user_name} <span>✦</span></p><h1>{activeItem === 'Overview' ? config.project.sprint : activeItem}</h1><p className={styles.description}>{config.project.description}</p></div><Button className={styles.planButton} variant="contained" color="secondary" startIcon={<Icon name="sparkles" size={16} />} onClick={() => setDialog('plan')}>Plan with AI</Button></section>
        <section className={styles.sprintBar}><div><span className={styles.statusPill}><span></span> On track</span><strong>{config.project.sprint}</strong><span className={styles.muted}>{config.project.sprintDates}</span></div><div className={styles.sprintMeta}><span><b>{config.project.daysRemaining}</b> days left</span><span className={styles.divider}></span><span><b>{config.project.completed}</b> / {config.project.planned} points delivered</span></div></section>
        <section className={styles.metrics}>{config.metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}</section>
        <section className={styles.gridTop}><VelocityCard data={config.velocity} /><SummaryCard summary={config.summary} /></section>
        <section className={styles.storySection}><div className={styles.sectionHeading}><div><p className={styles.eyebrow}>Current sprint</p><h2>Stories in flight <span>{visibleStories.length}</span></h2></div><div className={styles.sectionActions}><Button className={styles.filterButton} variant="outlined" startIcon={<Icon name="list-filter" size={15} />} onClick={() => setFilter(filter === 'All' ? 'High' : filter === 'High' ? 'Medium' : 'All')}>{filter === 'All' ? 'Filter' : `${filter} priority`}</Button><IconButton className={styles.moreButton} onClick={() => setDialog('story-options')} aria-label="More story options">•••</IconButton></div></div><StoryTable stories={visibleStories} /></section>
      </div>}
      {dialog === 'new' && <ActionDialog title="Create a story" description="Add a new item to the current sprint backlog." onClose={() => setDialog(null)}><form className={styles.dialogForm} onSubmit={addStory}><label htmlFor="story-title">Story title</label><input id="story-title" name="title" placeholder="What needs to be done?" autoFocus required /><label htmlFor="story-priority">Priority</label><select id="story-priority" name="priority" defaultValue="Medium"><option>High</option><option>Medium</option><option>Low</option></select><label htmlFor="story-points">Story points</label><input id="story-points" name="points" type="number" min="1" max="13" defaultValue="3" /><button className={styles.dialogPrimary} type="submit"><Icon name="plus" size={15} /> Add story</button></form></ActionDialog>}
      {dialog === 'plan' && <ActionDialog title="Planning assistant" description="Ask a Scrum planning question. The request is processed asynchronously using project context and historical evidence when workers are available." onClose={() => { setDialog(null); setPlanningState(null) }}><form className={styles.dialogForm} onSubmit={askPlanning}><label htmlFor="planning-question">Planning question</label><textarea id="planning-question" name="question" minLength="3" maxLength="2000" defaultValue="Which stories best fit the next sprint capacity?" required /><button className={styles.dialogPrimary} type="submit"><Icon name="sparkles" size={15} /> Queue analysis</button>{planningState && <p role="status">{planningState.status}: {planningState.message}</p>}</form></ActionDialog>}
      {dialog === 'story-options' && <InfoDialog title="Story options" description="Use the search field or priority filter to narrow the current sprint stories. More backlog actions will connect to the API next." onClose={() => setDialog(null)} />}
      {dialog === 'notifications' && <InfoDialog title="Notifications" description="You are all caught up. There are no new sprint alerts right now." onClose={() => setDialog(null)} />}
      {selectedMember && <InfoDialog title={selectedMember.name} description={selectedMember.members.map((member) => `${member.role} · ${member.status}`).join(' | ')} onClose={() => setSelectedMember(null)} />}
    </main>
  </div>
}

export default App
