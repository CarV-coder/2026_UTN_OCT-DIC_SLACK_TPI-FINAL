import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useMembers } from './WorkspaceContext'
import ChannelFormModal from '../components/WorkspaceModals/ChannelFormModal'
import InviteMemberModal from '../components/WorkspaceModals/InviteMemberModal'
import ManageMemberModal from '../components/WorkspaceModals/ManageMemberModal'
import WorkspaceSettingsModal from '../components/WorkspaceModals/WorkspaceSettingsModal'

/*
Controlador único de modales del workspace.
Los modales se montan una sola vez acá y cualquier consumidor los abre con
las acciones del contexto, evitando copias montadas en Sidebar, MemberPanel,
ChannelView y WorkspaceScreen.
*/

const WorkspaceModalContext = createContext(null)

const CLOSED_CHANNEL_FORM = {
  isOpen: false,
  initialChannel: null,
  onSuccess: null
}

export function WorkspaceModalProvider({ children }) {
  const { members } = useMembers()
  const [channel_form, setChannelForm] = useState(CLOSED_CHANNEL_FORM)
  const [is_invite_open, setIsInviteOpen] = useState(false)
  const [managed_member_id, setManagedMemberId] = useState(null)
  const [is_settings_open, setIsSettingsOpen] = useState(false)

  const openChannelForm = useCallback(({ initialChannel = null, onSuccess = null } = {}) => {
    setChannelForm({ isOpen: true, initialChannel, onSuccess })
  }, [])

  const closeChannelForm = useCallback(() => {
    setChannelForm((previous) => ({ ...previous, isOpen: false }))
  }, [])

  const openInvite = useCallback(() => setIsInviteOpen(true), [])
  const closeInvite = useCallback(() => setIsInviteOpen(false), [])

  const openManageMember = useCallback((member) => {
    const member_id =
      member && typeof member === 'object' ? member._id : member
    if (member_id) {
      setManagedMemberId(member_id)
    }
  }, [])

  const closeManageMember = useCallback(() => setManagedMemberId(null), [])

  const openSettings = useCallback(() => setIsSettingsOpen(true), [])
  const closeSettings = useCallback(() => setIsSettingsOpen(false), [])

  // Se resuelve desde la lista viva para no trabajar con un miembro obsoleto.
  const managed_member = useMemo(() => {
    if (!managed_member_id) {
      return null
    }
    return (
      members.find(
        (member) => String(member._id) === String(managed_member_id)
      ) || null
    )
  }, [members, managed_member_id])

  const activeModal = channel_form.isOpen
    ? 'channel'
    : is_invite_open
      ? 'invite'
      : managed_member_id
        ? 'member'
        : is_settings_open
          ? 'settings'
          : null

  const value = useMemo(() => ({
    openChannelForm,
    openInvite,
    openManageMember,
    openSettings,
    activeModal
  }), [
    openChannelForm,
    openInvite,
    openManageMember,
    openSettings,
    activeModal
  ])

  return (
    <WorkspaceModalContext.Provider value={value}>
      {children}

      <ChannelFormModal
        isOpen={channel_form.isOpen}
        onClose={closeChannelForm}
        initialChannel={channel_form.initialChannel}
        onSuccess={channel_form.onSuccess || undefined}
      />

      <InviteMemberModal
        isOpen={is_invite_open}
        onClose={closeInvite}
      />

      <ManageMemberModal
        isOpen={Boolean(managed_member)}
        onClose={closeManageMember}
        member={managed_member}
      />

      <WorkspaceSettingsModal
        isOpen={is_settings_open}
        onClose={closeSettings}
      />
    </WorkspaceModalContext.Provider>
  )
}

export function useWorkspaceModals() {
  const value = useContext(WorkspaceModalContext)
  if (!value) {
    throw new Error('useWorkspaceModals debe usarse dentro de WorkspaceModalProvider')
  }
  return value
}
