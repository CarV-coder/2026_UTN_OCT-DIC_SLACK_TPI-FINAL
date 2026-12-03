import { apiRequest } from './apiClient'

export async function getChannels(workspace_id, signal) {
  return apiRequest(`/api/workspaces/${encodeURIComponent(workspace_id)}/channels`, {
    method: 'GET',
    signal
  })
}

export async function searchChannels(workspace_id, term, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/channels/search?term=${encodeURIComponent(term)}`,
    {
      method: 'GET',
      signal
    }
  )
}

export async function getChannelById(workspace_id, channel_id, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/channels/${encodeURIComponent(channel_id)}`,
    {
      method: 'GET',
      signal
    }
  )
}

export async function createChannel(workspace_id, { name, description = '' }, signal) {
  return apiRequest(`/api/workspaces/${encodeURIComponent(workspace_id)}/channels`, {
    method: 'POST',
    signal,
    body: {
      name: name.trim(),
      description: description?.trim() ?? ''
    }
  })
}

export async function updateChannel(workspace_id, channel_id, { name, description }, signal) {
  const payload = {}
  if (name !== undefined) {
    payload.name = name.trim()
  }
  if (description !== undefined) {
    payload.description = description.trim()
  }

  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/channels/${encodeURIComponent(channel_id)}`,
    {
      method: 'PUT',
      signal,
      body: payload
    }
  )
}

export async function deleteChannel(workspace_id, channel_id, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/channels/${encodeURIComponent(channel_id)}`,
    {
      method: 'DELETE',
      signal
    }
  )
}
