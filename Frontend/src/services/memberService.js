import { apiRequest } from './apiClient'

export async function getWorkspaceMembers(workspace_id, signal) {
  return apiRequest(`/api/workspaces/${encodeURIComponent(workspace_id)}/members`, {
    method: 'GET',
    signal
  })
}

export async function inviteMember(workspace_id, { email, role = 'user' }, signal) {
  return apiRequest(`/api/workspaces/${encodeURIComponent(workspace_id)}/members/invite`, {
    method: 'POST',
    signal,
    body: {
      email: email.trim(),
      role
    }
  })
}

export async function acceptWorkspaceInvitation(workspace_id, invitation_token, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/members/accept-invite`,
    {
      method: 'POST',
      auth: false,
      signal,
      body: {
        invitation_token
      }
    }
  )
}

export async function updateMemberRole(workspace_id, member_id, role, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/members/${encodeURIComponent(member_id)}/role`,
    {
      method: 'PUT',
      signal,
      body: { role }
    }
  )
}

export async function removeMember(workspace_id, member_id, signal) {
  return apiRequest(
    `/api/workspaces/${encodeURIComponent(workspace_id)}/members/${encodeURIComponent(member_id)}`,
    {
      method: 'DELETE',
      signal
    }
  )
}
