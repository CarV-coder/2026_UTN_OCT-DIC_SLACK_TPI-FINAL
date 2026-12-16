import { apiRequest } from './apiClient'

/* ==================== MENSAJES DE CANAL ==================== */

export async function getChannelMessages(workspace_id, channel_id, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/channels/${encodeURIComponent(channel_id)}/messages`,
    {
      method: 'GET',
      signal
    }
  )
}

export async function createChannelMessage(
  workspace_id,
  channel_id,
  contenido,
  attachments = [],
  signal
) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/channels/${encodeURIComponent(channel_id)}/messages`,
    {
      method: 'POST',
      signal,
      body: {
        contenido: contenido.trim(),
        ...(attachments.length > 0 ? { attachments } : {})
      }
    }
  )
}

export async function updateChannelMessage(workspace_id, channel_id, message_id, contenido, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/channels/${encodeURIComponent(channel_id)}/messages/${encodeURIComponent(message_id)}`,
    {
      method: 'PUT',
      signal,
      body: {
        contenido: contenido.trim()
      }
    }
  )
}

export async function deleteChannelMessage(workspace_id, channel_id, message_id, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/channels/${encodeURIComponent(channel_id)}/messages/${encodeURIComponent(message_id)}`,
    {
      method: 'DELETE',
      signal
    }
  )
}

/* ==================== MENSAJES DIRECTOS ==================== */

export async function getDirectMessages(workspace_id, receiver_member_id, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/direct-messages/${encodeURIComponent(receiver_member_id)}`,
    {
      method: 'GET',
      signal
    }
  )
}

export async function sendDirectMessage(
  workspace_id,
  receiver_member_id,
  contenido,
  attachments = [],
  signal
) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/direct-messages/${encodeURIComponent(receiver_member_id)}`,
    {
      method: 'POST',
      signal,
      body: {
        contenido: contenido.trim(),
        ...(attachments.length > 0 ? { attachments } : {})
      }
    }
  )
}

export async function updateDirectMessage(workspace_id, message_id, contenido, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/direct-messages/${encodeURIComponent(message_id)}`,
    {
      method: 'PUT',
      signal,
      body: {
        contenido: contenido.trim()
      }
    }
  )
}

export async function deleteDirectMessage(workspace_id, message_id, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/direct-messages/${encodeURIComponent(message_id)}`,
    {
      method: 'DELETE',
      signal
    }
  )
}
