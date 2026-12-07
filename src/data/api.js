import config from './appConfig.json'

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
const apiBaseUrl = (configuredApiUrl || (import.meta.env.DEV ? config.api.baseUrl : '')).replace(/\/+$/, '')

let activeToken = ''

export async function apiRequest(path, { token, ...options } = {}) {
  if (!apiBaseUrl) {
    throw new Error('Backend API URL is not configured. Set VITE_API_URL in Netlify and redeploy the site.')
  }
  const headers = new Headers(options.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers })
  } catch {
    throw new Error(
      'Cannot reach the API. Verify VITE_API_URL and confirm the backend service is running.',
    )
  }
  const contentType = response.headers.get('content-type') || ''
  const body = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const message = typeof body === 'object' && body !== null
      ? body.detail || body.message
      : body
    if (response.status === 503) {
      throw new Error(
        `${message || 'The AI service is unavailable.'} Configure AI_API_KEY and a compatible embedding provider on the backend.`,
      )
    }
    throw new Error(message || `Request failed (${response.status})`)
  }

  return body
}

export function setApiToken(token) {
  activeToken = token
}

function request(path, options = {}) {
  const headers = new Headers(options.headers)
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  return apiRequest(path, { ...options, headers, token: activeToken })
}

export function getTeams() {
  return request('/teams')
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

export function getSprint(projectId) {
  const query = projectId ? `?project_id=${encodeURIComponent(projectId)}` : ''
  return request(`${config.api.sprint}${query}`)
}

export function getSprintById(sprintId) {
  return request(`/sprints/${sprintId}`)
}

export function createProject(project) {
  return request('/projects', { method: 'POST', body: JSON.stringify(project) })
}

export function setupProject(project) {
  return request('/projects/setup', { method: 'POST', body: JSON.stringify(project) })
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
  return updateSprint(sprintId, sprint)
}

export function updateSprintResources(sprintId, memberIds) {
  return request(`/sprints/${sprintId}/resources`, {
    method: 'PUT',
    body: JSON.stringify({ member_ids: memberIds }),
  })
}

export function addSprintResource(sprintId, resource) {
  return request(`/sprints/${sprintId}/resources/add`, {
    method: 'POST',
    body: JSON.stringify(resource),
  })
}

export function updateStory(storyId, story) {
  return request(`/stories/${storyId}`, { method: 'PUT', body: JSON.stringify(story) })
}

export function createImpediment(sprintId, impediment) {
  return request(`/sprints/${sprintId}/impediments`, {
    method: 'POST',
    body: JSON.stringify(impediment),
  })
}

export function updateImpediment(impedimentId, impediment) {
  return request(`/impediments/${impedimentId}`, {
    method: 'PUT',
    body: JSON.stringify(impediment),
  })
}

export function deleteImpediment(impedimentId) {
  return request(`/impediments/${impedimentId}`, { method: 'DELETE' })
}

export function assignTeamMember(memberId, projectId, teamId) {
  return request(`/admin/team-members/${memberId}/assign`, {
    method: 'POST',
    body: JSON.stringify({ project_id: projectId, team_id: teamId }),
  })
}

export function createTeamMember(member) {
  return request('/admin/team-members', { method: 'POST', body: JSON.stringify(member) })
}

export function deleteTeamMember(memberId) {
  return request(`/admin/team-members/${memberId}`, { method: 'DELETE' })
}

export function generateRequirementPlan(formData) {
  return request(config.api.planning, { method: 'POST', body: formData })
}

export function savePlannedStories(projectId, stories) {
  return request(config.api.planningSave, {
    method: 'POST',
    body: JSON.stringify({ project_id: projectId, stories }),
  })
}
