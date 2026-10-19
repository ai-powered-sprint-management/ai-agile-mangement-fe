import config from './appConfig.json'

const baseUrl = import.meta.env.VITE_API_URL || config.api.baseUrl

async function request(path, options = {}) {
  let token
  try { token = JSON.parse(localStorage.getItem('orbit-profile'))?.access_token } catch { token = undefined }
  let response
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error('Cannot reach the API server. Start the backend and try again.', { cause: error })
    }
    throw error
  }
  if (response.status === 401 && path !== '/auth/login') {
    localStorage.removeItem('orbit-profile')
    window.dispatchEvent(new Event('orbit-auth-expired'))
  }
  if (!response.ok) {
    if (response.status === 401 && path === '/auth/login') throw new Error('Incorrect user ID or password.')
    throw new Error(`API request failed: ${response.status}`)
  }
  if (response.status === 204) return null
  return response.json()
}

export function login(userId, password) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify({ user_id: userId, password }) })
}

export function getStories() {
  return request(config.api.stories)
}

export function getSprint() {
  return request('/sprints/current')
}

export function getTeams() {
  return request('/teams')
}

export function getProjects() {
  return request('/projects')
}

function adminRequest(path, profile, options = {}) {
  return request(path, { ...options, headers: { ...options.headers } })
}

export function deleteTeamMember(memberId, profile) {
  return adminRequest(`/admin/team-members/${memberId}`, profile, { method: 'DELETE' })
}

export function createTeamMember(member, profile) {
  return adminRequest('/admin/team-members', profile, { method: 'POST', body: JSON.stringify(member) })
}

export function assignTeamMember(memberId, projectId, teamId, profile) {
  return adminRequest(`/admin/team-members/${memberId}/assign`, profile, { method: 'POST', body: JSON.stringify({ project_id: projectId, team_id: teamId }) })
}

export function createStory(story) {
  return request(config.api.stories, { method: 'POST', body: JSON.stringify(story) })
}

export function requestPlanning(question, context = {}) {
  return request('/rag/query', { method: 'POST', body: JSON.stringify({ question, ...context }) })
}

export function getTaskStatus(taskId) {
  return request(`/tasks/${taskId}`)
}
