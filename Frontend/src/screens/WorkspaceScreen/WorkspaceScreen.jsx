import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { FaBars, FaHashtag, FaPlus, FaXmark } from 'react-icons/fa6'
import { useChannelContext } from '../../Contexts/ChannelContext'
import { useWorkspaceContext } from '../../Contexts/WorkspaceContext'
import Alert from '../../Components/Alert/Alert'
import ChannelView from '../../Components/ChannelView/ChannelView'
import DirectMessageView from '../../Components/DirectMessageView/DirectMessageView'
import { ChannelFormModal } from '../../Components/WorkspaceModals/WorkspaceModals'
import WorkspaceSidebar from '../../Components/WorkspaceSidebar/WorkspaceSidebar'
import './WorkspaceScreen.css'

/*
Pantalla del workspace:
- /workspace/:workspace_id
- /workspace/:workspace_id/:channel_id
- /workspace/:workspace_id/dm/:member_id

Los datos del workspace, canales y miembros vienen de WorkspaceContext.
Cuando hay un channel_id activo, ChannelView consume ChannelContext.
*/
function WorkspaceScreen() {
  const navigate = useNavigate()
  const { workspace_id, channel_id, member_id } = useParams()

  const {
    workspace_loading,
    workspace,
    workspace_error,
    channels,
    channels_loading,
    canManage,
    reloadAllWorkspaceData
  } = useWorkspaceContext()

  const channelContext = useChannelContext()
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [isCreateChannelOpen, setIsCreateChannelOpen] = useState(false)

  // Si entramos a /workspace/:workspace_id sin canal ni DM, redirigimos al primer canal disponible
  useEffect(() => {
    if (!channel_id && !member_id && !channels_loading && channels.length > 0) {
      navigate(`/workspace/${workspace_id}/${channels[0]._id}`, { replace: true })
    }
  }, [channel_id, member_id, channels_loading, channels, workspace_id, navigate])

  if (workspace_loading && !workspace) {
    return (
      <div
        className='ws-loading-screen'
        role='status'
        aria-live='polite'
        aria-busy='true'
      >
        <div className='ws-loading-screen__card'>
          <div className='ws-loading-screen__mark' aria-hidden='true'>
            <FaHashtag />
          </div>
          <span className='spinner spinner--lg' aria-hidden='true'></span>
          <p>Cargando espacio de trabajo…</p>
        </div>
      </div>
    )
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
      <div className='ws-mobile-topbar'>
        <button
          type='button'
          className='ws-mobile-menu-btn'
          onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
          aria-label='Abrir menú del workspace'
        >
          {isMobileSidebarOpen ? <FaXmark /> : <FaBars />}
        </button>
        <span className='ws-mobile-topbar__title'>
          {workspace?.nombre || 'Workspace'}
        </span>
      </div>

      {isMobileSidebarOpen && (
        <div
          className='ws-sidebar-backdrop'
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      <div className={`ws-sidebar-container${isMobileSidebarOpen ? ' ws-sidebar-container--open' : ''}`}>
        <WorkspaceSidebar onNavigate={() => setIsMobileSidebarOpen(false)} />
      </div>

      <main className='workspace-main'>
        {channel_id && channelContext ? (
          <ChannelView />
        ) : member_id ? (
          <DirectMessageView />
        ) : (
          <div className='ws-welcome-empty'>
            <div className='ws-welcome-empty__icon'>
              <FaHashtag />
            </div>
            <h2>Bienvenido a {workspace?.nombre || 'tu workspace'}</h2>
            <p>
              {workspace?.description ||
                'Seleccioná un canal o miembro en la barra lateral para empezar a conversar.'}
            </p>
            {!channels_loading && channels.length === 0 && canManage && (
              <button
                type='button'
                className='ws-welcome-empty__btn'
                onClick={() => setIsCreateChannelOpen(true)}
              >
                <FaPlus />
                <span>Crear primer canal</span>
              </button>
            )}
          </div>
        )}
      </main>

      <ChannelFormModal
        isOpen={isCreateChannelOpen}
        onClose={() => setIsCreateChannelOpen(false)}
        onSuccess={(channel) => {
          if (channel?._id) {
            navigate(`/workspace/${workspace_id}/${channel._id}`)
          }
        }}
      />
    </div>
  )
}

export default WorkspaceScreen
