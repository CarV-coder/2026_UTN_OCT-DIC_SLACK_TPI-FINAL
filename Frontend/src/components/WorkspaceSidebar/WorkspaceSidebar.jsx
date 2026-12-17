import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  FaArrowLeft,
  FaChevronDown,
  FaComments,
  FaGear,
  FaHeadphones,
  FaInbox,
  FaMicrophone,
  FaPlus,
  FaRightFromBracket,
  FaUserPlus,
  FaXmark
} from 'react-icons/fa6'
import {
  useChannels,
  useMembers,
  useWorkspaceData,
  useWorkspaceSession
} from '../../contexts/WorkspaceContext'
import { useWorkspaceModals } from '../../contexts/WorkspaceModalContext'
import useMenu from '../../hooks/useMenu'
import { removeAuthToken } from '../../utils/authToken'
import Avatar from '../Avatar/Avatar'
import SidebarChannelsSection from './SidebarChannelsSection'
import SidebarMembersSection from './SidebarMembersSection'
import './WorkspaceSidebar.css'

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
  const {
    openChannelForm,
    openInvite,
    openManageMember,
    openSettings
  } = useWorkspaceModals()

  const {
    isOpen: isMenuOpen,
    menuId,
    triggerRef: menuTriggerRef,
    menuRef,
    close: closeMenu,
    toggle: toggleMenu,
    handleTriggerKeyDown: handleMenuTriggerKeyDown,
    handleMenuKeyDown
  } = useMenu()
  const [channelsCollapsed, setChannelsCollapsed] = useState(false)
  const [dmsCollapsed, setDmsCollapsed] = useState(false)

  const user_name = currentUser?.name || currentUser?.email || 'Usuario'
  const role_label = getRoleLabel(currentRole)

  function openCreateChannel() {
    openChannelForm({
      onSuccess: (channel) => {
        if (channel?._id) {
          navigate(`/workspace/${workspace_id}/${channel._id}`)
          onNavigate?.()
        }
      }
    })
  }

  function openFromMenu(open_modal) {
    closeMenu()
    open_modal()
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
      <header className='ws-sidebar__header'>
        <div className='ws-sidebar__header-bar'>
          <div className='ws-sidebar__header-copy'>
            <span className='ws-sidebar__eyebrow'>Tu espacio de trabajo</span>
            <button
              ref={menuTriggerRef}
              type='button'
              className='ws-sidebar__switch'
              onClick={toggleMenu}
              onKeyDown={handleMenuTriggerKeyDown}
              aria-haspopup='menu'
              aria-expanded={isMenuOpen}
              aria-controls={menuId}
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
                onClick={() => openFromMenu(openSettings)}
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
          <Avatar name={user_name} className='ws-sidebar__identity-avatar' />
          <span className='ws-sidebar__identity-copy'>
            <strong title={user_name}>{user_name}</strong>
            <span>{role_label}</span>
          </span>
        </div>

        {isMenuOpen && (
          <div
            ref={menuRef}
            id={menuId}
            className='ws-sidebar__menu'
            role='menu'
            aria-label='Opciones del espacio'
            onKeyDown={handleMenuKeyDown}
          >
            <Link
              to='/home'
              className='ws-sidebar__menu-item'
              role='menuitem'
              onClick={() => {
                closeMenu()
                onNavigate?.()
              }}
            >
              <FaArrowLeft aria-hidden='true' />
              Volver a mis espacios
            </Link>

            {canManage && (
              <button
                type='button'
                className='ws-sidebar__menu-item'
                role='menuitem'
                onClick={() => openFromMenu(openCreateChannel)}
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
                onClick={() => openFromMenu(openInvite)}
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
                onClick={() => openFromMenu(openSettings)}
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
              onClick={() => {
                closeMenu()
                handleLogout()
              }}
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

        <SidebarChannelsSection
          channels={channels}
          channels_loading={channels_loading}
          channels_error={channels_error}
          reloadChannels={reloadChannels}
          canManage={canManage}
          workspace_id={workspace_id}
          collapsed={channelsCollapsed}
          onToggleCollapsed={() => setChannelsCollapsed((previous) => !previous)}
          onCreateChannel={openCreateChannel}
          onNavigate={onNavigate}
        />

        <SidebarMembersSection
          accepted_members={accepted_members}
          members_loading={members_loading}
          members_error={members_error}
          reloadMembers={reloadMembers}
          canManage={canManage}
          currentMember={currentMember}
          workspace_id={workspace_id}
          collapsed={dmsCollapsed}
          onToggleCollapsed={() => setDmsCollapsed((previous) => !previous)}
          onInvite={openInvite}
          onManageMember={openManageMember}
          canManageTargetMember={canManageTargetMember}
          onNavigate={onNavigate}
        />
      </div>

      <div className='ws-sidebar__user'>
        <Avatar name={user_name} className='ws-sidebar__user-avatar'>
          <span className='ws-sidebar__user-dot'></span>
        </Avatar>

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
    </aside>
  )
}

export default WorkspaceSidebar
