import Icon from './Icon'
import styles from './Sidebar.module.css'

function Sidebar({ config, user, activeItem, onNavigate, onAction }) {
  const initials = user.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  const scrumNavigation = [
    { label: 'Review', icon: 'presentation' },
    { label: 'Retrospective', icon: 'message-circle' },
    { label: 'Impediments', icon: 'octagon-alert' },
  ]
  const navigation = [
    ...config.navigation,
    ...scrumNavigation,
    ...(user.role === 'Admin' ? [{ label: 'Team management', icon: 'settings-2' }] : []),
  ]
  return <aside className={styles.sidebar}>
    <div className={styles.brand}><div className={styles.brandMark}>O</div><span>{config.app.name}</span></div>
    <div className={styles.workspaceLabel}>Workspace</div>
    <button className={styles.workspaceButton} type="button" onClick={() => onAction('workspace')}><span className={styles.workspaceAvatar}>{config.project.name[0]}</span><span>{config.project.name}</span><span className={styles.chevron}>⌄</span></button>
    <nav className={styles.nav} aria-label="Primary navigation">
      <div className={styles.navLabel}>Workspace</div>
      {navigation.map((item) => <button className={`${styles.navItem} ${activeItem === item.label ? styles.active : ''}`} key={item.label} type="button" onClick={() => onNavigate(item.label)}><Icon name={item.icon} size={17} /><span>{item.label}</span>{item.count && <span className={styles.count}>{item.count}</span>}</button>)}
    </nav>
    <div className={styles.sidebarBottom}>
      <div className={styles.aiCallout}><div className={styles.aiIcon}><Icon name="sparkles" size={16} /></div><strong>Project assistant</strong><p>Ask questions grounded in your project knowledge.</p><button type="button" onClick={() => onAction('rag')}>Ask a question <span>→</span></button></div>
      <button className={styles.settings} type="button" onClick={() => onAction('settings')}><Icon name="settings-2" size={17} /> Settings</button>
      <button className={styles.user} type="button" onClick={() => onAction('user')}><span className={styles.userAvatar}>{initials}</span><span><strong>{user.name}</strong><small>{user.role}</small></span><Icon name="more-horizontal" size={17} /></button>
    </div>
  </aside>
}

export default Sidebar