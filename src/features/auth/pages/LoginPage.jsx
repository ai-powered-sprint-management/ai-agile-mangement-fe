import { useState } from 'react'
import Button from '@mui/material/Button'
import Icon from '../../../components/Icon'
import { login } from '../../../data/api'
import styles from './LoginPage.module.css'

function LoginPage({ config, onLogin }) {
  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [ssoMessage, setSsoMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSsoMessage('')
    setIsSubmitting(true)
    try {
      const profile = await login(userId, password)
      setError('')
      onLogin(profile)
    } catch {
      setError('Enter the correct user ID and password to continue.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleSso() {
    setError('')
    setSsoMessage(config.auth.ssoAvailable ? 'SSO is ready to connect.' : 'SSO is not connected yet. Use your user ID and password for now.')
  }

  return <main className={styles.page}>
    <div className={styles.brand}><span className={styles.brandMark}>O</span><span>{config.app.name}</span></div>
    <section className={styles.layout}>
      <div className={styles.intro}>
        <div className={styles.signal}><Icon name="sparkles" size={16} /> AI-POWERED AGILE WORKSPACE</div>
        <h1>Make every sprint<br /><em>move smarter.</em></h1>
        <p>Bring your backlog, team rhythm, and intelligent planning signals into one focused workspace.</p>
        <div className={styles.preview}><div className={styles.previewTop}><span></span><span></span><span></span><small>SPRINT 24 · ON TRACK</small></div><div className={styles.previewBody}><div className={styles.previewLine}></div><div className={styles.previewLineShort}></div><div className={styles.previewStats}><b>68%</b><span> sprint progress</span><i></i><b>81%</b><span> capacity planned</span></div></div></div>
      </div>
      <div className={styles.formPanel}>
        <div className={styles.formIntro}><p className={styles.kicker}>WELCOME BACK</p><h2>Sign in to {config.app.name}</h2><p>Continue to your {config.project.name} workspace.</p></div>
        <Button className={styles.ssoButton} variant="outlined" fullWidth onClick={handleSso}><span className={styles.ssoIcon}>S</span>{config.auth.ssoLabel}<span className={styles.arrow}>→</span></Button>
        {ssoMessage && <p className={styles.message}>{ssoMessage}</p>}
        <div className={styles.separator}><span>or use your credentials</span></div>
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="user-id">User ID</label>
          <input id="user-id" type="text" value={userId} onChange={(event) => setUserId(event.target.value)} placeholder="Enter your user ID" autoComplete="username" />
          <label htmlFor="password">Password</label>
          <div className={styles.passwordField}><input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" /><button className={styles.passwordToggle} type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}><Icon name={showPassword ? 'eye-off' : 'eye'} size={16} /></button></div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <Button className={styles.submit} variant="contained" type="submit" fullWidth disabled={isSubmitting}>{isSubmitting ? 'Signing in...' : <>Sign in <span>→</span></>}</Button>
        </form>
        <p className={styles.footer}>Secure workspace access for your delivery team.</p>
      </div>
    </section>
  </main>
}

export default LoginPage
