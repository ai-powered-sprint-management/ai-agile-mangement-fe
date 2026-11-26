import { useState } from 'react'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import config from './data/appConfig.json'
import { apiRequest } from './data/api'
import Icon from './components/Icon'
import LoginPage from './features/auth/pages/LoginPage'
import PlanningDialog from './features/planning/PlanningDialog'
import Sidebar from './components/Sidebar'
import MetricCard from './components/MetricCard'
import VelocityCard from './components/VelocityCard'
import StoryTable from './components/StoryTable'
import SummaryCard from './components/SummaryCard'
import ActionDialog, { InfoDialog } from './components/ActionDialog'
import TeamDirectory from './features/team/TeamDirectory'
import styles from './App.module.css'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [accessToken, setAccessToken] = useState('')
  const [projectId, setProjectId] = useState('')
  const [activeItem, setActiveItem] = useState('Overview')
  const [query, setQuery] = useState('')
  const [stories, setStories] = useState(config.stories)
  const [dialog, setDialog] = useState(null)
  const [filter, setFilter] = useState('All')
  const [selectedMember, setSelectedMember] = useState(null)
  const visibleStories = stories.filter((story) => (filter === 'All' || story.priority === filter) && (story.title.toLowerCase().includes(query.toLowerCase()) || story.id.toLowerCase().includes(query.toLowerCase())))

  async function handleLogin(token) {
    const project = await apiRequest(config.api.project, { token })
    setAccessToken(token)
    setProjectId(project.id)
    setIsAuthenticated(true)
  }

  function handlePlannedStoriesSaved(savedStories) {
    setStories((current) => [
      ...savedStories.map((story) => ({
        id: story.key,
        title: story.title,
        type: story.story_type,
        priority: story.priority,
        points: story.points,
        status: 'To do',
        owner: story.owner_initials,
        ai: story.ai_signal,
      })),
      ...current,
    ])
    setDialog(null)
  }

  if (!isAuthenticated) {
    return <LoginPage config={config} onLogin={handleLogin} />
  }

  function addStory(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const title = form.get('title')
    if (!title) return
    setStories((current) => [{ id: `NSP-${250 + current.length}`, title, type: 'Feature', priority: form.get('priority'), points: Number(form.get('points')) || 3, status: 'To do', owner: 'SM', ai: 'Needs review' }, ...current])
    setDialog(null)
  }

  return <div className={styles.appShell}>
    <Sidebar config={config} activeItem={activeItem} onNavigate={setActiveItem} onAction={setDialog} />
    <main className={styles.main}>
      <header className={styles.topbar}><div className={styles.breadcrumb}><span>{config.project.name}</span><b>/</b><strong>{activeItem}</strong></div><div className={styles.topActions}><label className={styles.search}><Icon name="search" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories" aria-label="Search stories" /></label><IconButton className={styles.iconButton} onClick={() => setDialog('notifications')} aria-label="Notifications"><span className={styles.notificationDot}></span>◌</IconButton><Button className={styles.newButton} variant="contained" startIcon={<Icon name="plus" size={16} />} onClick={() => setDialog('new')}>New</Button></div></header>
      {activeItem === 'Team' ? <TeamDirectory teams={config.teams} onMemberSelect={(name, members) => setSelectedMember({ name, members })} /> : <div className={styles.content}>
        <section className={styles.intro}><div><p className={styles.eyebrow}>Good morning, Suraj <span>✦</span></p><h1>{activeItem === 'Overview' ? config.project.sprint : activeItem}</h1><p className={styles.description}>{config.project.description}</p></div><Button className={styles.planButton} variant="contained" color="secondary" startIcon={<Icon name="sparkles" size={16} />} onClick={() => setDialog('plan')}>Plan with AI</Button></section>
        <section className={styles.sprintBar}><div><span className={styles.statusPill}><span></span> On track</span><strong>{config.project.sprint}</strong><span className={styles.muted}>{config.project.sprintDates}</span></div><div className={styles.sprintMeta}><span><b>{config.project.daysRemaining}</b> days left</span><span className={styles.divider}></span><span><b>{config.project.completed}</b> / {config.project.planned} points delivered</span></div></section>
        <section className={styles.metrics}>{config.metrics.map((metric) => <MetricCard key={metric.label} metric={metric} />)}</section>
        <section className={styles.gridTop}><VelocityCard data={config.velocity} /><SummaryCard summary={config.summary} sprint={config.project} /></section>
        <section className={styles.storySection}><div className={styles.sectionHeading}><div><p className={styles.eyebrow}>Current sprint</p><h2>Stories in flight <span>{visibleStories.length}</span></h2></div><div className={styles.sectionActions}><Button className={styles.filterButton} variant="outlined" startIcon={<Icon name="list-filter" size={15} />} onClick={() => setFilter(filter === 'All' ? 'High' : filter === 'High' ? 'Medium' : 'All')}>{filter === 'All' ? 'Filter' : `${filter} priority`}</Button><IconButton className={styles.moreButton} onClick={() => setDialog('story-options')} aria-label="More story options">•••</IconButton></div></div><StoryTable stories={visibleStories} /></section>
      </div>}
      {dialog === 'new' && <ActionDialog title="Create a story" description="Add a new item to the current sprint backlog." onClose={() => setDialog(null)}><form className={styles.dialogForm} onSubmit={addStory}><label htmlFor="story-title">Story title</label><input id="story-title" name="title" placeholder="What needs to be done?" autoFocus required /><label htmlFor="story-priority">Priority</label><select id="story-priority" name="priority" defaultValue="Medium"><option>High</option><option>Medium</option><option>Low</option></select><label htmlFor="story-points">Story points</label><input id="story-points" name="points" type="number" min="1" max="13" defaultValue="3" /><button className={styles.dialogPrimary} type="submit"><Icon name="plus" size={15} /> Add story</button></form></ActionDialog>}
      {dialog === 'plan' && <PlanningDialog token={accessToken} projectId={projectId} onClose={() => setDialog(null)} onSaved={handlePlannedStoriesSaved} />}
      {dialog === 'story-options' && <InfoDialog title="Story options" description="Use the search field or priority filter to narrow the current sprint stories. More backlog actions will connect to the API next." onClose={() => setDialog(null)} />}
      {dialog === 'notifications' && <InfoDialog title="Notifications" description="You are all caught up. There are no new sprint alerts right now." onClose={() => setDialog(null)} />}
      {selectedMember && <InfoDialog title={selectedMember.name} description={selectedMember.members.map((member) => `${member.role} · ${member.status}`).join(' | ')} onClose={() => setSelectedMember(null)} />}
    </main>
  </div>
}

export default App
