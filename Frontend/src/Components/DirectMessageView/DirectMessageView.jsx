import React, { useMemo } from 'react'
import { useParams } from 'react-router'
import { FaArrowsRotate, FaCommentDots } from 'react-icons/fa6'
import { useWorkspaceContext } from '../../Contexts/WorkspaceContext'
import useDirectMessages from '../../hooks/useDirectMessages'
import MessageThread from '../MessageThread/MessageThread'
import '../ChannelView/ChannelView.css'

function DirectMessageView() {
  const { workspace_id, member_id } = useParams()
  const { members, currentMember } = useWorkspaceContext()

  const receiverMember = useMemo(() => {
    return members.find((m) => String(m._id) === String(member_id)) || null
  }, [members, member_id])

  const receiverName =
    receiverMember?.fk_id_usuario?.nombre ||
    receiverMember?.fk_id_usuario?.email ||
    'Mensaje directo'

  const receiverEmail = receiverMember?.fk_id_usuario?.email || ''

  const {
    direct_messages,
    direct_messages_loading,
    direct_messages_error,
    dm_action_loading,
    dm_action_error,
    reloadDirectMessages,
    sendMessage,
    editMessage,
    removeMessage,
    clearDmActionError
  } = useDirectMessages(workspace_id, member_id)

  return (
    <div className='channel-view'>
      <header className='ws-main-header'>
        <div className='ws-main-header__info'>
          <h1 className='ws-main-header__title'>
            <FaCommentDots className='ws-main-header__hash' />
            <span>{receiverName}</span>
          </h1>
          {receiverEmail && (
            <p className='ws-main-header__subtitle'>{receiverEmail}</p>
          )}
        </div>

        <div className='ws-main-header__actions'>
          <button
            type='button'
            className='ws-main-header__btn'
            onClick={reloadDirectMessages}
            title='Actualizar mensajes'
            aria-label='Actualizar mensajes'
          >
            <FaArrowsRotate />
          </button>
        </div>
      </header>

      <MessageThread
        messages={direct_messages}
        loading={direct_messages_loading}
        error={direct_messages_error}
        onRetry={reloadDirectMessages}
        actionLoading={dm_action_loading}
        actionError={dm_action_error}
        onClearActionError={clearDmActionError}
        onSendMessage={sendMessage}
        onEditMessage={editMessage}
        onDeleteMessage={removeMessage}
        currentMemberId={currentMember?._id}
        canModerate={false}
        placeholder={`Enviar un mensaje directo a ${receiverName}`}
        emptyText={`Todavía no hay mensajes directos con ${receiverName}.`}
      />
    </div>
  )
}

export default DirectMessageView
