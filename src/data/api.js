import config from './appConfig.json'

const baseUrl = import.meta.env.VITE_API_URL || config.api.baseUrl

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, { headers: { 'Content-Type': 'application/json', ...options.headers }, ...options })
  if (!response.ok) throw new Error(`API request failed: ${response.status}`)
  if (response.status === 204) return null
  return response.json()
}

export function login(userId, password) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify({ user_id: userId, password }) })
}

export function getStories() {
  return request(config.api.stories)
}

export function getTeams() {
  return request('/teams')
}

export function getProjects() {
  return request('/projects')
}

function adminRequest(path, profile, options = {}) {
  return request(path, { ...options, headers: { 'X-User-Role': profile.role, ...options.headers } })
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
