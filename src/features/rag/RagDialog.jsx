import { useState } from 'react'
import Button from '@mui/material/Button'
import ActionDialog from '../../components/ActionDialog'
import { apiRequest } from '../../data/api'
import styles from './RagDialog.module.css'

function RagDialog({ token, projectId, onClose }) {
  const [question, setQuestion] = useState('')
  const [response, setResponse] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function askQuestion(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await apiRequest('/rag/query', {
        method: 'POST',
        token,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, project_id: projectId }),
      })
      setResponse(result)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return <ActionDialog
    title="Ask the project assistant"
    description="Ask a question about this project. Answers use indexed project knowledge and show the retrieved source excerpts."
    onClose={onClose}
  >
    <form className={styles.form} onSubmit={askQuestion}>
      <label htmlFor="rag-question">Your question</label>
      <textarea id="rag-question" value={question} onChange={(event) => setQuestion(event.target.value)} minLength="3" maxLength="2000" rows="3" placeholder="What risks or lessons should we consider for the next sprint?" required />
      {error && <p className={styles.error} role="alert">{error}</p>}
      <Button className={styles.submit} variant="contained" type="submit" disabled={busy || question.trim().length < 3}>{busy ? 'Searching project knowledge…' : 'Ask question'}</Button>
    </form>
    {response && <section className={styles.answer} aria-live="polite">
      <p className={styles.confidence}>Evidence: {response.confidence}</p>
      <p className={styles.answerText}>{response.answer}</p>
      {response.sources.length > 0 && <div className={styles.sources}>
        <h3>Sources</h3>
        {response.sources.map((source, index) => <article key={`${source.source_uri}-${index}`}>
          <strong>{source.title}</strong>
          <small>{source.source_uri} · relevance {source.score}</small>
          <p>{source.excerpt}</p>
        </article>)}
      </div>}
      {response.sources.length === 0 && <p className={styles.noSources}>No matching project sources were retrieved. Treat the response as insufficiently grounded.</p>}
    </section>}
  </ActionDialog>
}

export default RagDialog
