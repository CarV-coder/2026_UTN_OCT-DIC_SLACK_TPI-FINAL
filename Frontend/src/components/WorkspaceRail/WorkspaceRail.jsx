import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  FaBoxArchive,
  FaEllipsis,
  FaHouse,
  FaPlus,
  FaRightFromBracket,
  FaScrewdriverWrench
} from 'react-icons/fa6'
import {
  useWorkspaceData,
  useWorkspaceListContext,
  useWorkspaceSession
} from '../../Contexts/WorkspaceContext'
import { removeAuthToken } from '../../utils/authToken'
import './WorkspaceRail.css'

/*
Barra de íconos de la izquierda (estilo Discord):
- Acceso a "Mis espacios", a todos los espacios del usuario y a la creación de uno nuevo.
- Accesos visuales a Archivos/Herramientas/Más (sin backend todavía).
- Avatar del usuario con un menú mínimo.

Los íconos sin funcionalidad quedan deshabilitados con un title que lo aclara,
para no simular acciones que todavía no existen.
*/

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

function WorkspaceRail() {
  const navigate = useNavigate()
  const { workspace_id, workspace } = useWorkspaceData()
  const { currentUser, currentMember } = useWorkspaceSession()
  const { workspaces_response } = useWorkspaceListContext()

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const userMenuRef = useRef(null)
  const triggerRef = useRef(null)

  useEffect(() => {
    if (!isUserMenuOpen) {
      return undefined
    }

    function handlePointerDown(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isUserMenuOpen])

  function handleLogout() {
    removeAuthToken()
    navigate('/login', { replace: true })
  }

  const user_name = currentUser?.name || currentUser?.email || 'Usuario'
  const workspace_name = workspace?.nombre || 'Espacio'
  const role_label =
    currentMember?.rol === 'owner'
      ? 'Propietario'
      : currentMember?.rol === 'admin'
        ? 'Administrador'
        : 'Miembro'

  const workspaces = workspaces_response?.data?.workspaces || []
  const current_workspace = workspace_id
    ? {
        workspace_id,
        workspace_nombre: workspace_name
      }
    : null
  const current_workspace_in_list = workspaces.some(
    (item) => String(item.workspace_id) === String(workspace_id)
  )
  const rail_workspaces = current_workspace_in_list
    ? workspaces
    : current_workspace
      ? [current_workspace, ...workspaces]
      : workspaces
  const create_workspace_to = workspace_id
    ? `/workspaces/new?fromWorkspace=${encodeURIComponent(workspace_id)}`
    : '/workspaces/new'

  return (
    <nav className='ws-rail' aria-label='Navegación de espacios'>
      <Link
        to='/home'
        className='ws-rail__btn'
        title='Mis espacios de trabajo'
        aria-label='Mis espacios de trabajo'
      >
        <FaHouse aria-hidden='true' />
      </Link>

      <span className='ws-rail__divider' aria-hidden='true'></span>

      <div className='ws-rail__workspaces'>
        {rail_workspaces.map((rail_workspace) => {
          const item_id = rail_workspace.workspace_id
          const item_name = rail_workspace.workspace_nombre || 'Espacio'
          const is_active = String(item_id) === String(workspace_id)

          return (
            <Link
              key={item_id}
              to={`/workspace/${item_id}`}
              className={`ws-rail__server${is_active ? ' ws-rail__server--active' : ''}`}
              title={item_name}
              aria-label={`${is_active ? 'Espacio actual' : 'Cambiar al espacio'}: ${item_name}`}
              aria-current={is_active ? 'page' : undefined}
            >
              <span className='ws-rail__server-label'>{getInitials(item_name)}</span>
            </Link>
          )
        })}
      </div>

      <Link
        to={create_workspace_to}
        state={workspace_id ? { fromWorkspaceName: workspace_name } : undefined}
        className='ws-rail__btn ws-rail__btn--add'
        title='Crear espacio de trabajo'
        aria-label='Crear espacio de trabajo'
      >
        <FaPlus aria-hidden='true' />
      </Link>

      <span className='ws-rail__divider' aria-hidden='true'></span>

      <div className='ws-rail__decorative'>
        <button
          type='button'
          className='ws-rail__btn'
          disabled
          title='Archivos (próximamente)'
          aria-label='Archivos (próximamente)'
        >
          <FaBoxArchive aria-hidden='true' />
        </button>
        <button
          type='button'
          className='ws-rail__btn'
          disabled
          title='Herramientas (próximamente)'
          aria-label='Herramientas (próximamente)'
        >
          <FaScrewdriverWrench aria-hidden='true' />
        </button>
        <button
          type='button'
          className='ws-rail__btn'
          disabled
          title='Más (próximamente)'
          aria-label='Más (próximamente)'
        >
          <FaEllipsis aria-hidden='true' />
        </button>
      </div>

      <div className='ws-rail__bottom' ref={userMenuRef}>
        {isUserMenuOpen && (
          <div className='ws-rail__menu' role='menu' aria-label='Opciones de usuario'>
            <div className='ws-rail__menu-identity'>
              <span className='ws-rail__menu-avatar' aria-hidden='true'>
                {getInitials(user_name)}
              </span>
              <span className='ws-rail__menu-copy'>
                <strong>{currentUser?.name || 'Sin nombre'}</strong>
                <span>{user_name}</span>
                <span className='ws-rail__menu-role'>{role_label}</span>
              </span>
            </div>

            <div className='ws-rail__menu-divider' role='separator'></div>

            <Link
              to='/home'
              className='ws-rail__menu-item'
              role='menuitem'
              onClick={() => setIsUserMenuOpen(false)}
            >
              <FaHouse aria-hidden='true' />
              Mis espacios
            </Link>

            <button
              type='button'
              className='ws-rail__menu-item ws-rail__menu-item--danger'
              role='menuitem'
              onClick={handleLogout}
            >
              <FaRightFromBracket aria-hidden='true' />
              Cerrar sesión
            </button>
          </div>
        )}

        <button
          ref={triggerRef}
          type='button'
          className='ws-rail__avatar'
          title={`${user_name} · ${role_label}`}
          aria-label='Abrir menú de usuario'
          aria-haspopup='menu'
          aria-expanded={isUserMenuOpen}
          onClick={() => setIsUserMenuOpen((previous) => !previous)}
        >
          <span aria-hidden='true'>{getInitials(user_name)}</span>
          <span className='ws-rail__status' aria-hidden='true'></span>
        </button>
      </div>
    </nav>
  )
}

export default WorkspaceRail
