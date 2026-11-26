import config from './appConfig.json'

const apiBaseUrl = import.meta.env.VITE_API_URL || config.api.baseUrl

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers })
  const contentType = response.headers.get('content-type') || ''
  const body = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const message = typeof body === 'object' && body !== null
      ? body.detail || body.message
      : body
    throw new Error(message || `Request failed (${response.status})`)
  }

  return body
}
