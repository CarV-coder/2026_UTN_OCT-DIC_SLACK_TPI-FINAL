import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { FaHashtag } from 'react-icons/fa6'
import {
  useChannelDataContext,
  useChannelMessageActions,
  useChannelMessagesContext
} from '../../contexts/ChannelContext'
import useRequest from '../../hooks/useRequest'
import {
  useMembers,
  useWorkspaceActions,
  useWorkspaceData,
  useWorkspaceSession
} from '../../contexts/WorkspaceContext'
import { useWorkspaceModals } from '../../contexts/WorkspaceModalContext'
import Alert from '../Alert/Alert'
import ConfirmModal from '../ConfirmModal/ConfirmModal'
import ConversationHeader from '../ConversationHeader/ConversationHeader'
import MessageThread from '../MessageThread/MessageThread'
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
      conversationKey={channel?._id || channel_name}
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
  const { openChannelForm } = useWorkspaceModals()
  const { reloadMessages } = useChannelMessageActions()

  const {
    channel,
    channel_loading,
    channel_error,
    reloadChannel
  } = useChannelDataContext()

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const {
    loading: deletingChannel,
    error: deleteError,
    sendRequest: sendDeleteChannel,
    reset: resetDeleteChannel
  } = useRequest()

  async function handleConfirmDeleteChannel() {
    if (!channel?._id || deletingChannel) return
    const res = await sendDeleteChannel((signal) =>
      deleteWorkspaceChannel(channel._id, signal)
    )
    if (res) {
      setIsDeleteModalOpen(false)
      navigate(`/workspace/${workspace_id}`, { replace: true })
    }
  }

  function handleCloseDeleteModal() {
    if (!deletingChannel) {
      setIsDeleteModalOpen(false)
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
        onEdit={
          channel
            ? () => openChannelForm({
                initialChannel: channel,
                onSuccess: () => reloadChannel()
              })
            : undefined
        }
        onDelete={
          channel
            ? () => {
                resetDeleteChannel()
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

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={handleCloseDeleteModal}
        onConfirm={handleConfirmDeleteChannel}
        title={`Eliminar #${channel?.name || 'canal'}`}
        confirmLabel='Eliminar canal'
        loadingLabel='Eliminando…'
        loading={deletingChannel}
        error={deleteError}
      >
        <p>
          ¿Seguro que querés eliminar el canal <strong>#{channel?.name}</strong>? Se borrarán todos sus mensajes.
        </p>
      </ConfirmModal>
    </div>
  )
}

export default ChannelView
