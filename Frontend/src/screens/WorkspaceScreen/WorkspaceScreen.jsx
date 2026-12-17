import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { FaBars, FaXmark } from 'react-icons/fa6'
import {
  useChannels,
  useWorkspaceActions,
  useWorkspaceData,
  useWorkspaceSession
} from '../../contexts/WorkspaceContext'
import {
  WorkspaceModalProvider,
  useWorkspaceModals
} from '../../contexts/WorkspaceModalContext'
import Alert from '../../components/Alert/Alert'
import BrandLoader from '../../components/BrandLoader/BrandLoader'
import ChannelView from '../../components/ChannelView/ChannelView'
import DirectMessageView from '../../components/DirectMessageView/DirectMessageView'
import WorkspaceMemberPanel from '../../components/WorkspaceMemberPanel/WorkspaceMemberPanel'
import WorkspaceRail from '../../components/WorkspaceRail/WorkspaceRail'
import WorkspaceSidebar from '../../components/WorkspaceSidebar/WorkspaceSidebar'
import WorkspaceWelcome from '../../components/WorkspaceWelcome/WorkspaceWelcome'
import './WorkspaceScreen.css'

/*
Pantalla del workspace:
- /workspace/:workspace_id
- /workspace/:workspace_id/:channel_id
- /workspace/:workspace_id/dm/:member_id

Layout (desktop): rail de íconos + panel de canales + conversación + miembros.
En móvil el panel y la lista de miembros pasan a ser cajones laterales.
*/

// El loader se mantiene visible al menos este tiempo para evitar parpadeos.
const MIN_LOADER_MS = 400

function WorkspaceScreen() {
  return (
    <WorkspaceModalProvider>
      <WorkspaceScreenContent />
    </WorkspaceModalProvider>
  )
}

function WorkspaceScreenContent() {
  const navigate = useNavigate()
  const { workspace_id, channel_id, member_id } = useParams()

  const { workspace, workspace_error } = useWorkspaceData()
  const { channels, channels_response, channels_error, channels_loading } = useChannels()
  const { canManage } = useWorkspaceSession()
  const { reloadAllWorkspaceData } = useWorkspaceActions()
  const { openChannelForm, activeModal } = useWorkspaceModals()

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isMobileSidebarLayout, setIsMobileSidebarLayout] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(max-width: 768px)').matches
  })
  const [isMembersOpen, setIsMembersOpen] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(min-width: 1280px)').matches
  })

  /*
  Mientras no haya datos del espacio actual (o de sus canales) mostramos el
  loader. Con el provider keyeado por workspace_id, al cambiar de espacio el
  estado arranca vacío, así que el loader aparece desde el primer render.
  */
  const is_loading_workspace =
    !workspace_error &&
    (!workspace ||
      (!channel_id && !member_id && !channels_response && !channels_error))

  const [is_loader_visible, setIsLoaderVisible] = useState(is_loading_workspace)
  const [initial_loader_start] = useState(() => Date.now())
  const loader_started_at_ref = useRef(initial_loader_start)

  useEffect(() => {
    if (is_loading_workspace) {
      if (!is_loader_visible) {
        loader_started_at_ref.current = Date.now()
        setIsLoaderVisible(true)
      }
      return undefined
    }

    if (!is_loader_visible) {
      return undefined
    }

    const elapsed = Date.now() - loader_started_at_ref.current
    const remaining = Math.max(0, MIN_LOADER_MS - elapsed)

    if (remaining === 0) {
      setIsLoaderVisible(false)
      return undefined
    }

    const timeout_id = setTimeout(() => setIsLoaderVisible(false), remaining)
    return () => clearTimeout(timeout_id)
  }, [is_loading_workspace, is_loader_visible])

  // La lista de miembros se muestra por defecto sólo en pantallas grandes.
  useEffect(() => {
    const media_query = window.matchMedia('(min-width: 1280px)')

    function handleChange(event) {
      setIsMembersOpen(event.matches)
    }

    media_query.addEventListener('change', handleChange)
    return () => media_query.removeEventListener('change', handleChange)
  }, [])

  // Mismo breakpoint que usa el CSS para el cajón lateral del sidebar.
  useEffect(() => {
    const media_query = window.matchMedia('(max-width: 768px)')

    function handleChange(event) {
      setIsMobileSidebarLayout(event.matches)
    }

    media_query.addEventListener('change', handleChange)
    return () => media_query.removeEventListener('change', handleChange)
  }, [])

  // Al cambiar de canal o de DM se cierran los cajones móviles.
  useEffect(() => {
    setIsMobileSidebarOpen(false)
    if (window.matchMedia('(max-width: 1279px)').matches) {
      setIsMembersOpen(false)
    }
  }, [channel_id, member_id])

  useEffect(() => {
    if (!isMobileSidebarOpen) {
      return undefined
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !activeModal) {
        setIsMobileSidebarOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMobileSidebarOpen, activeModal])

  function toggleMembers() {
    setIsMembersOpen((previous) => !previous)
  }

  if (is_loader_visible) {
    return <BrandLoader />
  }

  if (workspace_error && !workspace) {
    return (
      <div className='ws-fullscreen-state'>
        <div className='ws-fullscreen-card'>
          <Alert type='error'>{workspace_error}</Alert>
          <div className='ws-fullscreen-actions'>
            <button
              type='button'
              className='ws-panel-retry-btn'
              onClick={reloadAllWorkspaceData}
            >
              Reintentar
            </button>
            <Link to='/home' className='ws-fullscreen-link'>
              Volver a mis espacios de trabajo
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='workspace-layout'>
      {!channel_id && !member_id && (
        <div className='ws-mobile-topbar'>
          <button
            type='button'
            className='ws-mobile-menu-btn'
            onClick={() => setIsMobileSidebarOpen((previous) => !previous)}
            aria-label={
              isMobileSidebarOpen
                ? 'Cerrar menú del workspace'
                : 'Abrir menú del workspace'
            }
            aria-expanded={isMobileSidebarOpen}
            aria-controls='ws-sidebar'
          >
            {isMobileSidebarOpen ? <FaXmark /> : <FaBars />}
          </button>

          <span
            className='ws-mobile-topbar__title'
            title={workspace?.nombre || 'Workspace'}
          >
            {workspace?.nombre || 'Workspace'}
          </span>
        </div>
      )}

      {isMobileSidebarOpen && (
        <div
          className='ws-sidebar-backdrop'
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-hidden='true'
        ></div>
      )}

      <WorkspaceRail />

      <div
        id='ws-sidebar'
        className={`ws-sidebar-container${isMobileSidebarOpen ? ' ws-sidebar-container--open' : ''}`}
        inert={isMobileSidebarLayout && !isMobileSidebarOpen}
        aria-hidden={(isMobileSidebarLayout && !isMobileSidebarOpen) || undefined}
      >
        <WorkspaceSidebar onNavigate={() => setIsMobileSidebarOpen(false)} />
      </div>

      <main className='workspace-main'>
        {channel_id ? (
          <ChannelView
            membersOpen={isMembersOpen}
            onToggleMembers={toggleMembers}
            onOpenSidebar={() => setIsMobileSidebarOpen(true)}
          />
        ) : member_id ? (
          <DirectMessageView
            membersOpen={isMembersOpen}
            onToggleMembers={toggleMembers}
            onOpenSidebar={() => setIsMobileSidebarOpen(true)}
          />
        ) : (
          <WorkspaceWelcome
            workspace={workspace}
            showCreateChannel={
              canManage && !channels_loading && channels.length === 0
            }
            onCreateChannel={() =>
              openChannelForm({
                onSuccess: (channel) => {
                  if (channel?._id) {
                    navigate(`/workspace/${workspace_id}/${channel._id}`)
                  }
                }
              })
            }
          />
        )}
      </main>

      {(channel_id || member_id) && (
        <WorkspaceMemberPanel
          isOpen={isMembersOpen}
          onClose={() => setIsMembersOpen(false)}
        />
      )}
    </div>
  )
}

export default WorkspaceScreen
