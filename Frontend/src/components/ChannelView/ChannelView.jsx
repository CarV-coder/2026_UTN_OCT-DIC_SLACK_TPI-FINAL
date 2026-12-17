import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { FaHashtag } from 'react-icons/fa6'
import {
  useChannelDataContext,
  useChannelMessageActions,
  useChannelMessagesContext
} from '../../Contexts/ChannelContext'
import {
  useMembers,
  useWorkspaceActions,
  useWorkspaceData,
  useWorkspaceSession
} from '../../Contexts/WorkspaceContext'
import Alert from '../Alert/Alert'
import ConversationHeader from '../ConversationHeader/ConversationHeader'
import MessageThread from '../MessageThread/MessageThread'
import Modal from '../Modal/Modal'
import { ChannelFormModal } from '../WorkspaceModals/WorkspaceModals'
import './ChannelView.css'

/*
Consume solo los datos del canal activo y los mensajes. Se separa del
componente que usa ChannelMessagesContext para que la cabecera y los modales
no se re-rendericen con cada mensaje enviado o editado.
*/
function ChannelMessagesPanel({ channel, channel_name }) {
  const { currentMember, canManage } = useWorkspaceSession()
  const {
    messages,
    messages_loading,
    messages_error,
    message_action_loading,
    message_action_error
  } = useChannelMessagesContext()
  const {
    reloadMessages,
    sendMessage,
    editMessage,
    removeMessage,
    clearMessageActionError
  } = useChannelMessageActions()

  const intro = useMemo(() => ({
    icon: <FaHashtag />,
    title: `Bienvenido a #${channel_name}`,
    description:
      channel?.description ||
      `Este es el comienzo del canal #${channel_name}.`
  }), [channel?.description, channel_name])

  return (
    <MessageThread
      intro={intro}
      messages={messages}
      loading={messages_loading}
      error={messages_error}
      onRetry={reloadMessages}
      actionLoading={message_action_loading}
      actionError={message_action_error}
      onClearActionError={clearMessageActionError}
      onSendMessage={sendMessage}
      onEditMessage={editMessage}
      onDeleteMessage={removeMessage}
      currentMemberId={currentMember?._id}
      canModerate={canManage}
      placeholder={`Enviar un mensaje a #${channel_name}`}
      emptyText={`Todavía no hay mensajes en #${channel_name}. ¡Escribí el primero!`}
    />
  )
}

function ChannelView({ membersOpen = false, onToggleMembers, onOpenSidebar }) {
  const navigate = useNavigate()
  const { workspace_id } = useWorkspaceData()
  const { canManage } = useWorkspaceSession()
  const { members } = useMembers()
  const { deleteWorkspaceChannel } = useWorkspaceActions()
  const { reloadMessages } = useChannelMessageActions()

  const {
    channel,
    channel_loading,
    channel_error,
    reloadChannel
  } = useChannelDataContext()

  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [deletingChannel, setDeletingChannel] = useState(false)
  const [deleteError, setDeleteError] = useState(null)

  async function handleConfirmDeleteChannel() {
    if (!channel?._id || deletingChannel) return
    setDeletingChannel(true)
    setDeleteError(null)
    try {
      await deleteWorkspaceChannel(channel._id)
      setIsDeleteModalOpen(false)
      navigate(`/workspace/${workspace_id}`, { replace: true })
    } catch (err) {
      setDeleteError(err.message || 'No se pudo eliminar el canal')
      setDeletingChannel(false)
    }
  }

  if (channel_loading && !channel) {
    return (
      <div
        className='ws-panel-state ws-panel-state--loading'
        role='status'
        aria-live='polite'
        aria-busy='true'
      >
        <span className='spinner spinner--lg' aria-hidden='true'></span>
        <span>Cargando canal…</span>
      </div>
    )
  }

  if (channel_error && !channel) {
    return (
      <div className='ws-panel-state'>
        <Alert type='error'>{channel_error}</Alert>
        <button type='button' className='ws-panel-retry-btn' onClick={reloadChannel}>
          Reintentar
        </button>
      </div>
    )
  }

  const channel_name = channel?.name || 'canal'

  return (
    <div className='channel-view'>
      <ConversationHeader
        icon={<FaHashtag />}
        title={channel?.name || 'Canal'}
        topic={channel?.description}
        onRefresh={reloadMessages}
        canManage={canManage && Boolean(channel)}
        onEdit={channel ? () => setIsEditModalOpen(true) : undefined}
        onDelete={
          channel
            ? () => {
                setDeleteError(null)
                setIsDeleteModalOpen(true)
              }
            : undefined
        }
        onToggleMembers={onToggleMembers}
        onOpenSidebar={onOpenSidebar}
        membersOpen={membersOpen}
        memberCount={members?.length || 0}
      />

      <ChannelMessagesPanel channel={channel} channel_name={channel_name} />

      <ChannelFormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        initialChannel={channel}
        onSuccess={() => reloadChannel()}
      />

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title={`Eliminar #${channel?.name || 'canal'}`}
      >
        <div className='form-stack'>
          <p>
            ¿Seguro que querés eliminar el canal <strong>#{channel?.name}</strong>? Se borrarán todos sus mensajes.
          </p>
          {deleteError && <Alert type='error'>{deleteError}</Alert>}
          <div className='modal-actions'>
            <button
              type='button'
              className='modal-btn-secondary'
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={deletingChannel}
            >
              Cancelar
            </button>
            <button
              type='button'
              className='modal-btn-danger'
              onClick={handleConfirmDeleteChannel}
              disabled={deletingChannel}
            >
              {deletingChannel && (
                <span className='spinner spinner--sm spinner--on-brand' aria-hidden='true'></span>
              )}
              {deletingChannel ? 'Eliminando…' : 'Eliminar canal'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default ChannelView
