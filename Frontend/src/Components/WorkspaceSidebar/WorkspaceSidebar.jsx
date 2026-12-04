import React, { useMemo, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import {
  FaArrowLeft,
  FaGear,
  FaHashtag,
  FaMagnifyingGlass,
  FaPlus,
  FaRightFromBracket,
  FaUserGear,
  FaUserPlus
} from 'react-icons/fa6'
import { useWorkspaceContext } from '../../Contexts/WorkspaceContext'
import { removeAuthToken } from '../../utils/authToken'
import {
  ChannelFormModal,
  InviteMemberModal,
  ManageMemberModal,
  WorkspaceSettingsModal
} from '../WorkspaceModals/WorkspaceModals'
import './WorkspaceSidebar.css'

const AVATAR_COLORS = ['#2BAC76', '#1264A3', '#E01E5A', '#ECB22E', '#611F69', '#E8912D', '#0EB07D', '#C239B3']

function getAvatarColor(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i)) % AVATAR_COLORS.length
  }
  return AVATAR_COLORS[hash]
}

function WorkspaceSidebar({ onNavigate }) {
  const navigate = useNavigate()
  const {
    workspace_id,
    workspace,
    channels,
    channels_loading,
    channels_error,
    reloadChannels,
    members,
    members_loading,
    members_error,
    reloadMembers,
    currentUser,
    currentMember,
    currentRole,
    isOwner,
    canManage
  } = useWorkspaceContext()

  const [channelSearch, setChannelSearch] = useState('')
  const [isCreateChannelOpen, setIsCreateChannelOpen] = useState(false)
  const [isInviteMemberOpen, setIsInviteMemberOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [selectedMemberToManage, setSelectedMemberToManage] = useState(null)

  const filteredChannels = useMemo(() => {
    const query = channelSearch.trim().toLowerCase()
    if (!query) return channels
    return channels.filter((channel) =>
      channel.name?.toLowerCase().includes(query)
    )
  }, [channels, channelSearch])

  function canManageTargetMember(member) {
    if (!canManage || !currentMember) return false
    if (String(member._id) === String(currentMember._id)) return false
    if (member.rol === 'owner') return false
    if (!isOwner && member.rol === 'admin') return false
    return true
  }

  function handleLogout() {
    removeAuthToken()
    navigate('/login', { replace: true })
  }

  return (
    <aside className='ws-sidebar'>
      <div className='ws-sidebar__header'>
        <div className='ws-sidebar__title-row'>
          <h2 className='ws-sidebar__title' title={workspace?.nombre || 'Workspace'}>
            {workspace?.nombre || 'Cargando…'}
          </h2>
          {canManage && (
            <button
              type='button'
              className='ws-sidebar__icon-btn'
              onClick={() => setIsSettingsOpen(true)}
              title='Configuración del workspace'
              aria-label='Configuración del workspace'
            >
              <FaGear />
            </button>
          )}
        </div>

        <div className='ws-sidebar__user-row'>
          <span className='ws-sidebar__user-name'>
            {currentUser?.name || currentUser?.email}
          </span>
          {currentRole && <span className='ws-sidebar__role-pill'>{currentRole}</span>}
        </div>

        <div className='ws-sidebar__nav-actions'>
          <Link to='/home' className='ws-sidebar__top-link' onClick={onNavigate}>
            <FaArrowLeft />
            <span>Espacios</span>
          </Link>
          <button
            type='button'
            className='ws-sidebar__top-link ws-sidebar__top-link--btn'
            onClick={handleLogout}
          >
            <FaRightFromBracket />
            <span>Salir</span>
          </button>
        </div>
      </div>

      <div className='ws-sidebar__scroll'>
        {/* ==================== CANALES ==================== */}
        <section className='ws-sidebar__section'>
          <div className='ws-sidebar__section-header'>
            <span className='ws-sidebar__section-title'>Canales</span>
            {canManage && (
              <button
                type='button'
                className='ws-sidebar__icon-btn'
                onClick={() => setIsCreateChannelOpen(true)}
                title='Crear canal'
                aria-label='Crear canal'
              >
                <FaPlus />
              </button>
            )}
          </div>

          <div className='ws-sidebar__search'>
            <FaMagnifyingGlass className='ws-sidebar__search-icon' />
            <input
              type='search'
              className='ws-sidebar__search-input'
              placeholder='Buscar canales…'
              value={channelSearch}
              onChange={(e) => setChannelSearch(e.target.value)}
            />
          </div>

          {channels_loading && (
            <div
              className='ws-sidebar__skeletons'
              role='status'
              aria-live='polite'
              aria-busy='true'
            >
              <span className='sr-only'>Cargando canales…</span>
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <span className='ws-sidebar__skeleton-row' key={row} aria-hidden='true'>
                  <span className='skeleton ws-sidebar__skeleton-line'></span>
                </span>
              ))}
            </div>
          )}

          {!channels_loading && channels_error && (
            <div className='ws-sidebar__error'>
              <span>{channels_error}</span>
              <button type='button' onClick={reloadChannels}>Reintentar</button>
            </div>
          )}

          {!channels_loading && !channels_error && filteredChannels.length === 0 && (
            <p className='ws-sidebar__status'>
              {channelSearch ? 'Sin coincidencias' : 'No hay canales aún'}
            </p>
          )}

          {!channels_loading && !channels_error && filteredChannels.length > 0 && (
            <ul className='ws-sidebar__list'>
              {filteredChannels.map((channel) => (
                <li key={channel._id}>
                  <NavLink
                    to={`/workspace/${workspace_id}/${channel._id}`}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `ws-sidebar__item${isActive ? ' ws-sidebar__item--active' : ''}`
                    }
                  >
                    <FaHashtag className='ws-sidebar__hash' />
                    <span className='ws-sidebar__item-label'>{channel.name}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ==================== MIEMBROS / DMs ==================== */}
        <section className='ws-sidebar__section'>
          <div className='ws-sidebar__section-header'>
            <span className='ws-sidebar__section-title'>
              Miembros ({members.length})
            </span>
            {canManage && (
              <button
                type='button'
                className='ws-sidebar__icon-btn'
                onClick={() => setIsInviteMemberOpen(true)}
                title='Invitar miembro'
                aria-label='Invitar miembro'
              >
                <FaUserPlus />
              </button>
            )}
          </div>

          {members_loading && (
            <div
              className='ws-sidebar__skeletons'
              role='status'
              aria-live='polite'
              aria-busy='true'
            >
              <span className='sr-only'>Cargando miembros…</span>
              {[0, 1, 2, 3].map((row) => (
                <span
                  className='ws-sidebar__skeleton-row ws-sidebar__skeleton-row--member'
                  key={row}
                  aria-hidden='true'
                >
                  <span className='skeleton skeleton--circle'></span>
                  <span className='skeleton ws-sidebar__skeleton-line'></span>
                </span>
              ))}
            </div>
          )}

          {!members_loading && members_error && (
            <div className='ws-sidebar__error'>
              <span>{members_error}</span>
              <button type='button' onClick={reloadMembers}>Reintentar</button>
            </div>
          )}

          {!members_loading && !members_error && members.length === 0 && (
            <p className='ws-sidebar__status'>Sin miembros</p>
          )}

          {!members_loading && !members_error && members.length > 0 && (
            <ul className='ws-sidebar__list'>
              {members.map((member) => {
                const user = member.fk_id_usuario
                const memberName = user?.nombre || user?.email || 'Usuario'
                const isSelf = Boolean(currentMember && String(member._id) === String(currentMember._id))
                const isAccepted = member.invitacion_aceptada !== false
                const manageable = canManageTargetMember(member)

                return (
                  <li key={member._id} className='ws-sidebar__member-row'>
                    {isAccepted ? (
                      <NavLink
                        to={`/workspace/${workspace_id}/dm/${member._id}`}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          `ws-sidebar__item ws-sidebar__item--member${isActive ? ' ws-sidebar__item--active' : ''}`
                        }
                      >
                        <span
                          className='ws-sidebar__member-avatar'
                          style={{ backgroundColor: getAvatarColor(memberName) }}
                        >
                          {memberName.charAt(0).toUpperCase()}
                        </span>
                        <span className='ws-sidebar__item-label'>
                          {memberName}
                          {isSelf ? ' (Tú)' : ''}
                        </span>
                        {member.rol !== 'user' && (
                          <span className='ws-sidebar__member-badge'>{member.rol}</span>
                        )}
                      </NavLink>
                    ) : (
                      <div className='ws-sidebar__item ws-sidebar__item--pending'>
                        <span
                          className='ws-sidebar__member-avatar'
                          style={{ backgroundColor: getAvatarColor(memberName) }}
                        >
                          {memberName.charAt(0).toUpperCase()}
                        </span>
                        <span className='ws-sidebar__item-label'>{memberName}</span>
                        <span className='ws-sidebar__pending-badge'>Pendiente</span>
                      </div>
                    )}

                    {manageable && (
                      <button
                        type='button'
                        className='ws-sidebar__member-manage-btn'
                        onClick={() => setSelectedMemberToManage(member)}
                        title={`Gestionar a ${memberName}`}
                        aria-label={`Gestionar a ${memberName}`}
                      >
                        <FaUserGear />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {canManage && (
            <button
              type='button'
              className='ws-sidebar__add-member-btn'
              onClick={() => setIsInviteMemberOpen(true)}
            >
              <FaUserPlus />
              <span>Agregar miembro</span>
            </button>
          )}
        </section>
      </div>

      <ChannelFormModal
        isOpen={isCreateChannelOpen}
        onClose={() => setIsCreateChannelOpen(false)}
        onSuccess={(channel) => {
          if (channel?._id) {
            navigate(`/workspace/${workspace_id}/${channel._id}`)
            onNavigate?.()
          }
        }}
      />

      <InviteMemberModal
        isOpen={isInviteMemberOpen}
        onClose={() => setIsInviteMemberOpen(false)}
      />

      <WorkspaceSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <ManageMemberModal
        isOpen={Boolean(selectedMemberToManage)}
        onClose={() => setSelectedMemberToManage(null)}
        member={selectedMemberToManage}
      />
    </aside>
  )
}

export default WorkspaceSidebar
