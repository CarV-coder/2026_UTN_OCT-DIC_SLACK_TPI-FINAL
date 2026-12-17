import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import {
  FaArrowLeft,
  FaChevronDown,
  FaComments,
  FaGear,
  FaHashtag,
  FaHeadphones,
  FaInbox,
  FaMicrophone,
  FaPlus,
  FaRightFromBracket,
  FaUserGear,
  FaUserPlus,
  FaXmark
} from 'react-icons/fa6'
import {
  useChannels,
  useMembers,
  useWorkspaceData,
  useWorkspaceSession
} from '../../Contexts/WorkspaceContext'
import { removeAuthToken } from '../../utils/authToken'
import Alert from '../Alert/Alert'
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

function getInitials(value = '') {
  const clean_value = String(value).trim()
  if (!clean_value) {
    return '?'
  }

  const parts = clean_value.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
}

function getRoleLabel(role) {
  if (role === 'owner') return 'Propietario'
  if (role === 'admin') return 'Administrador'
  return 'Miembro'
}

function WorkspaceSidebar({ onNavigate }) {
  const navigate = useNavigate()
  const { workspace_id, workspace } = useWorkspaceData()
  const { channels, channels_loading, channels_error, reloadChannels } = useChannels()
  const { members, members_loading, members_error, reloadMembers } = useMembers()
  const {
    currentUser,
    currentMember,
    currentRole,
    isOwner,
    canManage
  } = useWorkspaceSession()

  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [channelsCollapsed, setChannelsCollapsed] = useState(false)
  const [dmsCollapsed, setDmsCollapsed] = useState(false)
  const [isCreateChannelOpen, setIsCreateChannelOpen] = useState(false)
  const [isInviteMemberOpen, setIsInviteMemberOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [selectedMemberToManage, setSelectedMemberToManage] = useState(null)

  const headerRef = useRef(null)

  const user_name = currentUser?.name || currentUser?.email || 'Usuario'
  const role_label = getRoleLabel(currentRole)

  useEffect(() => {
    if (!isMenuOpen) {
      return undefined
    }

    function handlePointerDown(event) {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setIsMenuOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsMenuOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMenuOpen])

  function openModal(setter) {
    setIsMenuOpen(false)
    setter(true)
  }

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

  const accepted_members = useMemo(
    () => members.filter((member) => member.invitacion_aceptada !== false),
    [members]
  )

  return (
    <aside className='ws-sidebar' aria-label='Canales y mensajes directos'>
      <header className='ws-sidebar__header' ref={headerRef}>
        <div className='ws-sidebar__header-bar'>
          <div className='ws-sidebar__header-copy'>
            <span className='ws-sidebar__eyebrow'>Tu espacio de trabajo</span>
            <button
              type='button'
              className='ws-sidebar__switch'
              onClick={() => setIsMenuOpen((previous) => !previous)}
              aria-haspopup='menu'
              aria-expanded={isMenuOpen}
            >
              <span className='ws-sidebar__title' title={workspace?.nombre || 'Workspace'}>
                {workspace?.nombre || 'Cargando…'}
              </span>
              <FaChevronDown aria-hidden='true' />
            </button>
          </div>

          <div className='ws-sidebar__header-actions'>
            {canManage && (
              <button
                type='button'
                className='ws-sidebar__header-btn'
                onClick={() => openModal(setIsSettingsOpen)}
                title='Configuración del espacio'
                aria-label='Configuración del espacio'
              >
                <FaGear aria-hidden='true' />
              </button>
            )}
            <button
              type='button'
              className='ws-sidebar__header-btn ws-sidebar__close'
              onClick={onNavigate}
              title='Cerrar menú'
              aria-label='Cerrar menú'
            >
              <FaXmark aria-hidden='true' />
            </button>
          </div>
        </div>

        <div className='ws-sidebar__identity'>
          <span
            className='ws-sidebar__identity-avatar'
            style={{ backgroundColor: getAvatarColor(user_name) }}
            aria-hidden='true'
          >
            {getInitials(user_name)}
          </span>
          <span className='ws-sidebar__identity-copy'>
            <strong title={user_name}>{user_name}</strong>
            <span>{role_label}</span>
          </span>
        </div>

        {isMenuOpen && (
          <div className='ws-sidebar__menu' role='menu' aria-label='Opciones del espacio'>
            <Link
              to='/home'
              className='ws-sidebar__menu-item'
              role='menuitem'
              onClick={onNavigate}
            >
              <FaArrowLeft aria-hidden='true' />
              Volver a mis espacios
            </Link>

            {canManage && (
              <button
                type='button'
                className='ws-sidebar__menu-item'
                role='menuitem'
                onClick={() => openModal(setIsCreateChannelOpen)}
              >
                <FaPlus aria-hidden='true' />
                Crear canal
              </button>
            )}

            {canManage && (
              <button
                type='button'
                className='ws-sidebar__menu-item'
                role='menuitem'
                onClick={() => openModal(setIsInviteMemberOpen)}
              >
                <FaUserPlus aria-hidden='true' />
                Invitar miembro
              </button>
            )}

            {canManage && (
              <button
                type='button'
                className='ws-sidebar__menu-item'
                role='menuitem'
                onClick={() => openModal(setIsSettingsOpen)}
              >
                <FaGear aria-hidden='true' />
                Configuración del espacio
              </button>
            )}

            <div className='ws-sidebar__menu-divider' role='separator'></div>

            <button
              type='button'
              className='ws-sidebar__menu-item ws-sidebar__menu-item--danger'
              role='menuitem'
              onClick={handleLogout}
            >
              <FaRightFromBracket aria-hidden='true' />
              Cerrar sesión
            </button>
          </div>
        )}
      </header>

      <div className='ws-sidebar__scroll'>
        <div className='ws-sidebar__quick'>
          <button
            type='button'
            className='ws-sidebar__quick-item'
            disabled
            title='Sin leer (próximamente)'
          >
            <FaInbox aria-hidden='true' />
            <span>Sin leer</span>
          </button>
          <button
            type='button'
            className='ws-sidebar__quick-item'
            disabled
            title='Hilos de conversaciones (próximamente)'
          >
            <FaComments aria-hidden='true' />
            <span>Hilos de conversaciones</span>
          </button>
        </div>

        {/* ==================== CANALES ==================== */}
        <section className='ws-sidebar__section' aria-label='Canales'>
          <div className='ws-sidebar__section-header'>
            <button
              type='button'
              className='ws-sidebar__section-toggle'
              onClick={() => setChannelsCollapsed((previous) => !previous)}
              aria-expanded={!channelsCollapsed}
            >
              <FaChevronDown aria-hidden='true' />
              <span>Canales</span>
            </button>

            {canManage && (
              <button
                type='button'
                className='ws-sidebar__icon-btn'
                onClick={() => setIsCreateChannelOpen(true)}
                title='Crear canal'
                aria-label='Crear canal'
              >
                <FaPlus aria-hidden='true' />
              </button>
            )}
          </div>

          {!channelsCollapsed && (
            <>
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
                <Alert
                  type='error'
                  compact
                  action={
                    <button type='button' className='alert__action-btn' onClick={reloadChannels}>
                      Reintentar
                    </button>
                  }
                >
                  {channels_error}
                </Alert>
              )}

              {!channels_loading && !channels_error && channels.length === 0 && (
                <p className='ws-sidebar__status'>No hay canales aún</p>
              )}

              {!channels_loading && !channels_error && channels.length > 0 && (
                <ul className='ws-sidebar__list'>
                  {channels.map((channel) => (
                    <li key={channel._id}>
                      <NavLink
                        to={`/workspace/${workspace_id}/${channel._id}`}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          `ws-sidebar__item${isActive ? ' ws-sidebar__item--active' : ''}`
                        }
                        title={channel.name}
                      >
                        <FaHashtag className='ws-sidebar__hash' aria-hidden='true' />
                        <span className='ws-sidebar__item-label'>{channel.name}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}

              {canManage && (
                <button
                  type='button'
                  className='ws-sidebar__add-row'
                  onClick={() => setIsCreateChannelOpen(true)}
                >
                  <FaPlus aria-hidden='true' />
                  <span>Añadir canales</span>
                </button>
              )}
            </>
          )}
        </section>

        {/* ==================== MENSAJES DIRECTOS ==================== */}
        <section className='ws-sidebar__section' aria-label='Mensajes directos'>
          <div className='ws-sidebar__section-header'>
            <button
              type='button'
              className='ws-sidebar__section-toggle'
              onClick={() => setDmsCollapsed((previous) => !previous)}
              aria-expanded={!dmsCollapsed}
            >
              <FaChevronDown aria-hidden='true' />
              <span>Mensajes directos</span>
            </button>

            {canManage && (
              <button
                type='button'
                className='ws-sidebar__icon-btn'
                onClick={() => setIsInviteMemberOpen(true)}
                title='Invitar miembro'
                aria-label='Invitar miembro'
              >
                <FaUserPlus aria-hidden='true' />
              </button>
            )}
          </div>

          {!dmsCollapsed && (
            <>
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
                <Alert
                  type='error'
                  compact
                  action={
                    <button type='button' className='alert__action-btn' onClick={reloadMembers}>
                      Reintentar
                    </button>
                  }
                >
                  {members_error}
                </Alert>
              )}

              {!members_loading && !members_error && accepted_members.length === 0 && (
                <p className='ws-sidebar__status'>Sin miembros</p>
              )}

              {!members_loading && !members_error && accepted_members.length > 0 && (
                <ul className='ws-sidebar__list'>
                  {accepted_members.map((member) => {
                    const user = member.fk_id_usuario
                    const member_name = user?.nombre || user?.email || 'Usuario'
                    const is_self = Boolean(
                      currentMember && String(member._id) === String(currentMember._id)
                    )
                    const manageable = canManageTargetMember(member)

                    return (
                      <li key={member._id} className='ws-sidebar__member-row'>
                        <NavLink
                          to={`/workspace/${workspace_id}/dm/${member._id}`}
                          onClick={onNavigate}
                          className={({ isActive }) =>
                            `ws-sidebar__item ws-sidebar__item--member${
                              isActive ? ' ws-sidebar__item--active' : ''
                            }`
                          }
                          title={member_name}
                        >
                          <span
                            className='ws-sidebar__member-avatar'
                            style={{ backgroundColor: getAvatarColor(member_name) }}
                            aria-hidden='true'
                          >
                            {member_name.charAt(0).toUpperCase()}
                            <span className='ws-sidebar__member-presence'></span>
                          </span>
                          <span className='ws-sidebar__item-label'>
                            {member_name}
                            {is_self ? ' (tú)' : ''}
                          </span>
                        </NavLink>

                        {manageable && (
                          <button
                            type='button'
                            className='ws-sidebar__member-manage-btn'
                            onClick={() => setSelectedMemberToManage(member)}
                            title={`Gestionar a ${member_name}`}
                            aria-label={`Gestionar a ${member_name}`}
                          >
                            <FaUserGear aria-hidden='true' />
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
                  className='ws-sidebar__add-row'
                  onClick={() => setIsInviteMemberOpen(true)}
                >
                  <FaUserPlus aria-hidden='true' />
                  <span>Añadir compañeros</span>
                </button>
              )}
            </>
          )}
        </section>
      </div>

      <div className='ws-sidebar__user'>
        <span
          className='ws-sidebar__user-avatar'
          style={{ backgroundColor: getAvatarColor(user_name) }}
          aria-hidden='true'
        >
          {getInitials(user_name)}
          <span className='ws-sidebar__user-dot'></span>
        </span>

        <div className='ws-sidebar__user-copy'>
          <strong title={user_name}>{user_name}</strong>
          <span>En línea</span>
        </div>

        <div className='ws-sidebar__user-actions'>
          <button
            type='button'
            disabled
            title='Micrófono (próximamente)'
            aria-label='Micrófono (próximamente)'
          >
            <FaMicrophone aria-hidden='true' />
          </button>
          <button
            type='button'
            disabled
            title='Auriculares (próximamente)'
            aria-label='Auriculares (próximamente)'
          >
            <FaHeadphones aria-hidden='true' />
          </button>
          <button
            type='button'
            onClick={handleLogout}
            title='Cerrar sesión'
            aria-label='Cerrar sesión'
          >
            <FaRightFromBracket aria-hidden='true' />
          </button>
        </div>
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
