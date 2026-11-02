import config from './appConfig.json'

const baseUrl = import.meta.env.VITE_API_URL || config.api.baseUrl
const inFlightGetRequests = new Map()

function request(path, options = {}) {
  let token
  try { token = JSON.parse(localStorage.getItem('orbit-profile'))?.access_token } catch { token = undefined }
  const method = (options.method || 'GET').toUpperCase()
  const requestKey = `${method}:${path}:${token || ''}`
  if (method === 'GET' && inFlightGetRequests.has(requestKey)) {
    return inFlightGetRequests.get(requestKey)
  }
  const requestPromise = performRequest(path, options, token)
  if (method === 'GET') {
    inFlightGetRequests.set(requestKey, requestPromise)
    requestPromise.then(
      () => inFlightGetRequests.delete(requestKey),
      () => inFlightGetRequests.delete(requestKey),
    )
  }
  return requestPromise
}

async function performRequest(path, options, token) {
  let response
  try {
    const isFormData = options.body instanceof FormData
    response = await fetch(`${baseUrl}${path}`, { ...options, headers: { ...(!isFormData ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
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
    let detail
    try { detail = (await response.json()).detail } catch { detail = undefined }
    throw new Error(detail || `API request failed: ${response.status}`)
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

export function getSprint(projectId) {
  const query = projectId ? `?project_id=${encodeURIComponent(projectId)}` : ''
  return request(`/sprints/current${query}`)
}

export function getProjectSprints(projectId) {
  return request(`/projects/${projectId}/sprints`)
}

export function getProjectStories(projectId, { offset = 0, limit = 50, status, priority, search } = {}) {
  const params = new URLSearchParams({ offset: String(offset), limit: String(limit) })
  if (status) params.set('status_filter', status)
  if (priority) params.set('priority_filter', priority)
  if (search) params.set('search', search)
  return request(`/projects/${projectId}/stories?${params}`)
}

export function getProjectReport(projectId) {
  return request(`/projects/${projectId}/reports`)
}

export function getSprintById(sprintId) {
  return request(`/sprints/${sprintId}`)
}

export function updateSprintResources(sprintId, memberIds) {
  return request(`/sprints/${sprintId}/resources`, {
    method: 'PUT',
    body: JSON.stringify({ member_ids: memberIds }),
  })
}

export function getTeams() {
  return request('/teams')
}

export function updateStory(storyId, story) {
  return request(`/stories/${storyId}`, { method: 'PUT', body: JSON.stringify(story) })
}

export function getProjects() {
  return request('/projects')
}

export function createProject(project) {
  return request('/projects', { method: 'POST', body: JSON.stringify(project) })
}

export function updateProject(projectId, project) {
  return request(`/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(project) })
}

export function deleteProject(projectId) {
  return request(`/projects/${projectId}`, { method: 'DELETE' })
}

export function createSprint(projectId, sprint) {
  return request(`/projects/${projectId}/sprints`, { method: 'POST', body: JSON.stringify(sprint) })
}

export function updateSprint(sprintId, sprint) {
  return request(`/sprints/${sprintId}`, { method: 'PUT', body: JSON.stringify(sprint) })
}

export function deleteSprint(sprintId) {
  return request(`/sprints/${sprintId}`, { method: 'DELETE' })
}

export function updateSprintDetails(sprintId, sprint) {
  return request(`/sprints/${sprintId}`, { method: 'PUT', body: JSON.stringify(sprint) })
}

export function createImpediment(sprintId, impediment) {
  return request(`/sprints/${sprintId}/impediments`, { method: 'POST', body: JSON.stringify(impediment) })
}

export function updateImpediment(impedimentId, impediment) {
  return request(`/impediments/${impedimentId}`, { method: 'PUT', body: JSON.stringify(impediment) })
}

export function deleteImpediment(impedimentId) {
  return request(`/impediments/${impedimentId}`, { method: 'DELETE' })
}

export function deleteStory(storyId) {
  return request(`/stories/${storyId}`, { method: 'DELETE' })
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

export function generateRequirementPlan(formData) {
  return request('/planning/from-document', { method: 'POST', body: formData })
}

export function savePlannedStories(projectId, stories) {
  return request('/planning/stories', {
    method: 'POST',
    body: JSON.stringify({ project_id: projectId, stories }),
  })
}
