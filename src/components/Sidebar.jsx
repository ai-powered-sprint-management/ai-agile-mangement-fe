import Icon from './Icon'
import styles from './Sidebar.module.css'

function Sidebar({ config, activeItem, onNavigate, onAction, isAdmin, collapsed, mobileOpen, onToggle, onClose, workspaceName }) {
  const scrumNavigation = [{ label: 'Review', icon: 'presentation' }, { label: 'Retrospective', icon: 'message-circle' }, { label: 'Impediments', icon: 'octagon-alert' }]
  const navigation = isAdmin ? [...config.navigation, ...scrumNavigation, { label: 'Team management', icon: 'settings-2' }] : [...config.navigation, ...scrumNavigation]
  const sidebarClass = [styles.sidebar, collapsed && styles.collapsed, mobileOpen && styles.mobileOpen].filter(Boolean).join(' ')
  return <>
    {mobileOpen && <button className={styles.backdrop} type="button" aria-label="Close navigation" onClick={onClose} />}
    <aside className={sidebarClass}>
      <div className={styles.brand}>
        <div className={styles.brandIdentity}><div className={styles.brandMark}>O</div><span className={styles.brandName}>{config.app.name}</span></div>
        <button className={styles.toggle} type="button" onClick={mobileOpen ? onClose : onToggle} aria-label={mobileOpen ? 'Close navigation' : collapsed ? 'Expand navigation' : 'Collapse navigation'} title={mobileOpen ? 'Close navigation' : collapsed ? 'Expand navigation' : 'Collapse navigation'}><Icon name={mobileOpen ? 'x' : 'menu'} size={18} /></button>
      </div>
      <div className={styles.workspaceLabel}>Workspace</div>
      <button className={styles.workspaceButton} type="button" onClick={() => onAction('workspace')} title={collapsed ? workspaceName : undefined}><span className={styles.workspaceAvatar}>{workspaceName?.slice(0, 1) || 'N'}</span><span className={styles.workspaceName}>{workspaceName || config.project.name}</span><span className={styles.chevron}>⌄</span></button>
      <nav className={styles.nav} aria-label="Primary navigation">
        <div className={styles.navLabel}>Workspace</div>
        {navigation.map((item) => <button className={`${styles.navItem} ${activeItem === item.label ? styles.active : ''}`} key={item.label} type="button" aria-label={collapsed ? item.label : undefined} title={collapsed ? item.label : undefined} onClick={() => onNavigate(item.label)}><Icon name={item.icon} size={17} /><span className={styles.navText}>{item.label}</span>{item.count && <span className={styles.count}>{item.count}</span>}</button>)}
      </nav>
      <div className={styles.sidebarBottom}>
        <div className={styles.aiCallout}><div className={styles.aiIcon}><Icon name="sparkles" size={16} /></div><strong>Planning assistant</strong><p>Turn your backlog into a confident plan.</p><button type="button" onClick={() => onNavigate('Backlog')}>Review backlog <span>→</span></button></div>
        <button className={styles.settings} type="button" onClick={() => onAction('settings')} title={collapsed ? 'Settings' : undefined}><Icon name="settings-2" size={17} /><span className={styles.navText}>Settings</span></button>
        <button className={styles.user} type="button" onClick={() => onAction('user')} title={collapsed ? (isAdmin ? 'Suraj Maurya' : 'Sprint Tester') : undefined}><span className={styles.userAvatar}>SM</span><span className={styles.userDetails}><strong>{isAdmin ? 'Suraj Maurya' : 'Sprint Tester'}</strong><small>{isAdmin ? 'Admin' : 'Tester'}</small></span><Icon className={styles.userMore} name="more-horizontal" size={17} /></button>
      </div>
    </aside>
  </>
}

export default Sidebar