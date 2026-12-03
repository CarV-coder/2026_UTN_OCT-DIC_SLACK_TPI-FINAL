import { apiRequest } from './apiClient'

export async function getAllWorkspaces(signal) {
  return apiRequest('/api/workspaces', {
    method: 'GET',
    signal
  })
}

export async function getWorkspaceById(workspace_id, signal) {
  return apiRequest(`/api/workspaces/${encodeURIComponent(workspace_id)}`, {
    method: 'GET',
    signal
  })
}

export async function createWorkspace(name, description, signal) {
  return apiRequest('/api/workspaces', {
    method: 'POST',
    signal,
    body: {
      name: name.trim(),
      description: description?.trim() ?? ''
    }
  })
}

export async function updateWorkspace(workspace_id, { name, description }, signal) {
  const payload = {}
  if (name !== undefined) {
    payload.name = name.trim()
  }
  if (description !== undefined) {
    payload.description = description.trim()
  }

  return apiRequest(`/api/workspaces/${encodeURIComponent(workspace_id)}`, {
    method: 'PUT',
    signal,
    body: payload
  })
}

export async function deleteWorkspace(workspace_id, signal) {
  return apiRequest(`/api/workspaces/${encodeURIComponent(workspace_id)}`, {
    method: 'DELETE',
    signal
  })
}

export async function getWorkspaceMembers(workspace_id, signal) {
  return apiRequest(`/api/workspaces/${encodeURIComponent(workspace_id)}/members`, {
    method: 'GET',
    signal
  })
}
