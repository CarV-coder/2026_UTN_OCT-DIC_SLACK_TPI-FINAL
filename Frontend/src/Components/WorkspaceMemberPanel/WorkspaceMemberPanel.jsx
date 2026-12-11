import React, { useEffect, useMemo, useState } from 'react'
import { FaGear, FaUserPlus, FaXmark } from 'react-icons/fa6'
import { useWorkspaceContext } from '../../Contexts/WorkspaceContext'
import {
  InviteMemberModal,
  WorkspaceSettingsModal
} from '../WorkspaceModals/WorkspaceModals'
import './WorkspaceMemberPanel.css'

const AVATAR_COLORS = ['#2BAC76', '#1264A3', '#E01E5A', '#ECB22E', '#611F69', '#E8912D', '#0EB07D', '#C239B3']

function getAvatarColor(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i)) % AVATAR_COLORS.length
  }
  return AVATAR_COLORS[hash]
}

function getRoleLabel(role) {
  if (role === 'owner') return 'Propietario'
  if (role === 'admin') return 'Administrador'
  return 'Miembro'
}

function WorkspaceMemberPanel({ isOpen, onClose }) {
  const {
    members,
    members_loading,
    members_error,
    reloadMembers,
    currentMember,
    canManage
  } = useWorkspaceContext()

  const [isInviteOpen, setIsInviteOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  const { accepted_members, pending_members } = useMemo(() => {
    const accepted = []
    const pending = []

    members.forEach((member) => {
      if (member.invitacion_aceptada === false) {
        pending.push(member)
      } else {
        accepted.push(member)
      }
    })

    const role_weight = { owner: 0, admin: 1, user: 2 }
    accepted.sort(
      (a, b) => (role_weight[a.rol] ?? 3) - (role_weight[b.rol] ?? 3)
    )

    return { accepted_members: accepted, pending_members: pending }
  }, [members])

  useEffect(() => {
    if (!isOpen || isInviteOpen || isSettingsOpen) {
      return undefined
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isInviteOpen, isSettingsOpen, onClose])

  if (!isOpen) {
    return null
  }

  const total_members = accepted_members.length + pending_members.length

  function renderMemberRow(member, is_pending = false) {
    const user = member.fk_id_usuario
    const member_name = user?.nombre || user?.email || 'Usuario'
    const is_self = Boolean(
      currentMember && String(member._id) === String(currentMember._id)
    )

    return (
      <li className='ws-members__row' key={member._id}>
        <span
          className={`ws-members__avatar${is_pending ? ' ws-members__avatar--pending' : ''}`}
          style={{ backgroundColor: getAvatarColor(member_name) }}
          aria-hidden='true'
        >
          {member_name.charAt(0).toUpperCase()}
          {!is_pending && <span className='ws-members__presence'></span>}
        </span>

        <span className='ws-members__copy'>
          <span className='ws-members__name' title={member_name}>
            {member_name}
            {is_self && <span className='ws-members__self'>tú</span>}
          </span>
          <span className='ws-members__role'>
            {is_pending ? 'Invitación pendiente' : getRoleLabel(member.rol)}
          </span>
        </span>
      </li>
    )
  }

  return (
    <>
      <div
        className='ws-members-backdrop'
        onClick={onClose}
        aria-hidden='true'
      ></div>

      <aside
        className='ws-members'
        aria-label='Miembros del espacio de trabajo'
      >
        <div className='ws-members__header'>
          <h2 className='ws-members__title'>
            Miembros <span className='ws-members__count'>— {total_members}</span>
          </h2>

          <div className='ws-members__header-actions'>
            {canManage && (
              <button
                type='button'
                className='ws-members__icon-btn'
                onClick={() => setIsSettingsOpen(true)}
                title='Configuración del espacio'
                aria-label='Configuración del espacio'
              >
                <FaGear aria-hidden='true' />
              </button>
            )}
            <button
              type='button'
              className='ws-members__icon-btn ws-members__close'
              onClick={onClose}
              title='Cerrar lista de miembros'
              aria-label='Cerrar lista de miembros'
            >
              <FaXmark aria-hidden='true' />
            </button>
          </div>
        </div>

        <div className='ws-members__scroll'>
          {members_loading && (
            <div
              className='ws-members__skeletons'
              role='status'
              aria-live='polite'
              aria-busy='true'
            >
              <span className='sr-only'>Cargando miembros…</span>
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <span className='ws-members__skeleton-row' key={row} aria-hidden='true'>
                  <span className='skeleton skeleton--circle'></span>
                  <span className='skeleton ws-members__skeleton-line'></span>
                </span>
              ))}
            </div>
          )}

          {!members_loading && members_error && (
            <div className='ws-members__error'>
              <span>{members_error}</span>
              <button type='button' onClick={reloadMembers}>Reintentar</button>
            </div>
          )}

          {!members_loading && !members_error && total_members === 0 && (
            <p className='ws-members__status'>Todavía no hay miembros.</p>
          )}

          {!members_loading && !members_error && accepted_members.length > 0 && (
            <>
              <h3 className='ws-members__group'>
                En línea <span>— {accepted_members.length}</span>
              </h3>
              <ul className='ws-members__list'>
                {accepted_members.map((member) => renderMemberRow(member))}
              </ul>
            </>
          )}

          {!members_loading && !members_error && pending_members.length > 0 && (
            <>
              <h3 className='ws-members__group ws-members__group--pending'>
                Pendientes <span>— {pending_members.length}</span>
              </h3>
              <ul className='ws-members__list'>
                {pending_members.map((member) => renderMemberRow(member, true))}
              </ul>
            </>
          )}
        </div>

        {canManage && (
          <div className='ws-members__footer'>
            <button
              type='button'
              className='ws-members__invite-btn'
              onClick={() => setIsInviteOpen(true)}
            >
              <FaUserPlus aria-hidden='true' />
              <span>Invitar personas</span>
            </button>
          </div>
        )}

        <InviteMemberModal
          isOpen={isInviteOpen}
          onClose={() => setIsInviteOpen(false)}
        />

        <WorkspaceSettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
        />
      </aside>
    </>
  )
}

export default WorkspaceMemberPanel
