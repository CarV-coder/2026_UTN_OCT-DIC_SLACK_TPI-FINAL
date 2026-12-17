import React, { useMemo } from 'react'
import { useParams } from 'react-router'
import { FaCommentDots } from 'react-icons/fa6'
import ConversationHeader from '../ConversationHeader/ConversationHeader'
import {
  useMembers,
  useWorkspaceSession
} from '../../contexts/WorkspaceContext'
import useDirectMessages from '../../hooks/useDirectMessages'
import MessageThread from '../MessageThread/MessageThread'
import '../ChannelView/ChannelView.css'

function DirectMessageView({ membersOpen = false, onToggleMembers, onOpenSidebar }) {
  const { workspace_id, member_id } = useParams()
  const { members } = useMembers()
  const { currentMember } = useWorkspaceSession()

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

  const intro = useMemo(() => ({
    icon: <FaCommentDots />,
    title: `Conversación con ${receiverName}`,
    description:
      'Este es el comienzo de tu historial de mensajes directos con esta persona.'
  }), [receiverName])

  return (
    <div className='channel-view'>
      <ConversationHeader
        icon={<FaCommentDots />}
        title={receiverName}
        topic={receiverEmail}
        onRefresh={reloadDirectMessages}
        onToggleMembers={onToggleMembers}
        onOpenSidebar={onOpenSidebar}
        membersOpen={membersOpen}
        memberCount={members.length}
      />

      <MessageThread
        intro={intro}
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
        conversationKey={member_id}
        placeholder={`Enviar un mensaje directo a ${receiverName}`}
        emptyText={`Todavía no hay mensajes directos con ${receiverName}.`}
      />
    </div>
  )
}

export default DirectMessageView
