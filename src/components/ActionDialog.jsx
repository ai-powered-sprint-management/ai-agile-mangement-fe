import Icon from './Icon'
import Button from '@mui/material/Button'
import styles from './ActionDialog.module.css'

function ActionDialog({ title, description, children, onClose, className }) {
  return <div className={styles.backdrop} role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={`${styles.dialog} ${className || ''}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <button className={styles.close} type="button" onClick={onClose} aria-label="Close dialog">×</button>
      <p className={styles.kicker}>ORBIT WORKSPACE</p>
      <h2 id="dialog-title">{title}</h2>
      <p className={styles.description}>{description}</p>
      {children}
    </section>
  </div>
}

export function InfoDialog({ title, description, onClose }) {
  return <ActionDialog title={title} description={description} onClose={onClose}><Button className={styles.primary} variant="contained" startIcon={<Icon name="check" size={15} />} onClick={onClose}>Done</Button></ActionDialog>
}

export default ActionDialog
