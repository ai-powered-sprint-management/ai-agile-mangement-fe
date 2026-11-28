import { useState } from 'react'
import Button from '@mui/material/Button'
import Icon from '../../../components/Icon'
import { apiRequest } from '../../../data/api'
import styles from './LoginPage.module.css'

function LoginPage({ config, onLogin }) {
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [ssoMessage, setSsoMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSsoMessage('')
    setError('')
    setBusy(true)
    try {
      const session = await apiRequest('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, password }),
      })
      await onLogin(session)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  function handleSso() {
    setError('')
    setSsoMessage(config.auth.ssoAvailable ? 'SSO is ready to connect.' : 'SSO is not connected yet. Use your user ID and password for now.')
  }

  return <main className={styles.page}>
    <div className={styles.brand}><span className={styles.brandMark}>O</span><span>{config.app.name}</span></div>
    <div className={styles.workspacePreview} aria-hidden="true">
      <div className={styles.previewCard}>
        <div className={styles.previewHeader}><span>BACKLOG</span><i /></div>
        <div className={styles.previewRow}><i /><span /><b /></div>
        <div className={styles.previewRow}><i /><span /><b /></div>
        <div className={styles.previewRow}><i /><span /><b /></div>
      </div>
      <div className={styles.previewConnector}><span>AI PLANNING</span><i>→</i></div>
      <div className={`${styles.previewCard} ${styles.previewPlan}`}>
        <div className={styles.previewHeader}><span>SPRINT PLAN</span><i /></div>
        <div className={styles.previewPlanContent}>
          <div className={styles.previewAvatars}><i /><i /><i /></div>
          <div className={styles.previewCapacity}><span /><span /></div>
        </div>
        <div className={styles.previewPlanFooter}><span /><span /><span /></div>
      </div>
      <div className={styles.previewConnector}><span>DELIVERY</span><i>→</i></div>
      <div className={`${styles.previewCard} ${styles.previewChart}`}>
        <div className={styles.previewHeader}><span>PROGRESS</span><i /></div>
        <svg viewBox="0 0 120 34" preserveAspectRatio="none">
          <path d="M2 28 C18 26 19 17 34 20 S53 28 69 14 S91 19 118 4" />
        </svg>
        <div className={styles.previewChartFooter}><span /><span /><span /><span /><span /></div>
      </div>
    </div>
    <section className={styles.layout}>
      <div className={styles.intro}>
        <div className={styles.signal}><Icon name="sparkles" size={16} /> AI-POWERED AGILE WORKSPACE</div>
        <h1>Move from<br /><em>backlog to impact.</em></h1>
        <p>Orbit brings your team, sprint work, and AI-assisted planning together so you can make clearer delivery decisions.</p>
        <div className={styles.workflow} aria-label="Orbit workflow">
          <div className={styles.workflowStep}>
            <span className={styles.workflowIcon}><Icon name="layers" size={17} /></span>
            <span><strong>Organize</strong><small>Shape the backlog</small></span>
          </div>
          <span className={styles.workflowConnector} aria-hidden="true"></span>
          <div className={styles.workflowStep}>
            <span className={styles.workflowIcon}><Icon name="sparkles" size={17} /></span>
            <span><strong>Plan</strong><small>Balance team capacity</small></span>
          </div>
          <span className={styles.workflowConnector} aria-hidden="true"></span>
          <div className={styles.workflowStep}>
            <span className={styles.workflowIcon}><Icon name="chart-no-axes-combined" size={17} /></span>
            <span><strong>Deliver</strong><small>See progress clearly</small></span>
          </div>
        </div>
        <div className={styles.aiPreview}>
          <span className={styles.aiPreviewIcon}><Icon name="sparkles" size={16} /></span>
          <div className={styles.aiPreviewCopy}>
            <div className={styles.aiPreviewHeading}><strong>Meet your planning copilot</strong><span>AI PREVIEW</span></div>
            <p>Find a clearer path from team capacity to a sprint you can deliver.</p>
            <div className={styles.aiPreviewTags}><span>Capacity-aware</span><span>Risk signals</span><span>Smarter planning</span></div>
          </div>
          <span className={styles.aiPreviewGlow} aria-hidden="true" />
        </div>
      </div>
      <div className={styles.formPanel}>
        <div className={styles.formIntro}><p className={styles.kicker}>WELCOME BACK</p><h2>Sign in to {config.app.name}</h2><p>Continue to your {config.project.name} workspace.</p></div>
        {config.auth.ssoAvailable && <>
          <Button className={styles.ssoButton} variant="outlined" fullWidth onClick={handleSso}><span className={styles.ssoIcon}>S</span>{config.auth.ssoLabel}<span className={styles.arrow}>→</span></Button>
          {ssoMessage && <p className={styles.message}>{ssoMessage}</p>}
          <div className={styles.separator}><span>or use your credentials</span></div>
        </>}
        <form className={styles.loginForm} onSubmit={handleSubmit} noValidate>
          <label htmlFor="user-id">User ID</label>
          <input id="user-id" type="text" value={userId} onChange={(event) => setUserId(event.target.value)} placeholder="Enter your user ID" autoComplete="username" required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" required />
          {error && <p className={styles.error} role="alert">{error}</p>}
          <Button className={styles.submit} variant="contained" type="submit" fullWidth disabled={busy}>{busy ? 'Signing in…' : <>Sign in <span>→</span></>}</Button>
        </form>
        <p className={styles.footer}>Secure workspace access for your delivery team.</p>
      </div>
    </section>
  </main>
}

export default LoginPage
