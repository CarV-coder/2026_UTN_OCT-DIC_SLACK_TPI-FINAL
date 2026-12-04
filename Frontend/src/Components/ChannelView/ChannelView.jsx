import React, { useState } from 'react'
import { useNavigate } from 'react-router'
import { FaArrowsRotate, FaHashtag, FaPen, FaTrash } from 'react-icons/fa6'
import { useChannelContext } from '../../Contexts/ChannelContext'
import { useWorkspaceContext } from '../../Contexts/WorkspaceContext'
import Alert from '../Alert/Alert'
import MessageThread from '../MessageThread/MessageThread'
import Modal from '../Modal/Modal'
import { ChannelFormModal } from '../WorkspaceModals/WorkspaceModals'
import './ChannelView.css'

function ChannelView() {
  const navigate = useNavigate()
  const {
    workspace_id,
    currentMember,
    canManage,
    deleteWorkspaceChannel
  } = useWorkspaceContext()

  const {
    channel,
    channel_loading,
    channel_error,
    reloadChannel,
    messages,
    messages_loading,
    messages_error,
    message_action_loading,
    message_action_error,
    reloadMessages,
    sendMessage,
    editMessage,
    removeMessage,
    clearMessageActionError
  } = useChannelContext()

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

  return (
    <div className='channel-view'>
      <header className='ws-main-header'>
        <div className='ws-main-header__info'>
          <h1 className='ws-main-header__title'>
            <FaHashtag className='ws-main-header__hash' />
            <span>{channel?.name || 'Canal'}</span>
          </h1>
          {channel?.description && (
            <p className='ws-main-header__subtitle'>{channel.description}</p>
          )}
        </div>

        <div className='ws-main-header__actions'>
          <button
            type='button'
            className='ws-main-header__btn'
            onClick={reloadMessages}
            title='Actualizar mensajes'
            aria-label='Actualizar mensajes'
          >
            <FaArrowsRotate />
          </button>

          {canManage && channel && (
            <>
              <button
                type='button'
                className='ws-main-header__btn'
                onClick={() => setIsEditModalOpen(true)}
                title='Editar canal'
                aria-label='Editar canal'
              >
                <FaPen />
              </button>
              <button
                type='button'
                className='ws-main-header__btn ws-main-header__btn--danger'
                onClick={() => {
                  setDeleteError(null)
                  setIsDeleteModalOpen(true)
                }}
                title='Eliminar canal'
                aria-label='Eliminar canal'
              >
                <FaTrash />
              </button>
            </>
          )}
        </div>
      </header>

      <MessageThread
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
        placeholder={`Enviar un mensaje a #${channel?.name || 'canal'}`}
        emptyText={`Todavía no hay mensajes en #${channel?.name || 'este canal'}. ¡Escribí el primero!`}
      />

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
