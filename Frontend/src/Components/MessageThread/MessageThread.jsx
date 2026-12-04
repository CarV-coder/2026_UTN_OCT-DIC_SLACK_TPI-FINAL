import React, { useEffect, useRef, useState } from 'react'
import { FaPaperPlane, FaPen, FaTrash } from 'react-icons/fa6'
import Alert from '../Alert/Alert'
import './MessageThread.css'

const MAX_MESSAGE_LENGTH = 3000

const AVATAR_COLORS = ['#2BAC76', '#1264A3', '#E01E5A', '#ECB22E', '#611F69', '#E8912D', '#0EB07D', '#C239B3']

function getAvatarColor(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash + name.charCodeAt(i)) % AVATAR_COLORS.length
  }
  return AVATAR_COLORS[hash]
}

function formatMessageTime(dateString) {
  if (!dateString) return ''
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function extractSender(message) {
  const member = message.fk_id_miembro || message.fk_id_emisor
  if (!member) {
    return { memberId: null, name: 'Usuario', role: null }
  }
  if (typeof member === 'string') {
    return { memberId: member, name: 'Usuario', role: null }
  }
  const user = member.fk_id_usuario
  const name = user?.nombre || user?.email || 'Usuario'
  return {
    memberId: member._id || null,
    name,
    role: member.rol || null
  }
}

function MessageThread({
  messages = [],
  loading = false,
  error = null,
  onRetry,
  actionLoading = false,
  actionError = null,
  onClearActionError,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  currentMemberId = null,
  canModerate = false,
  placeholder = 'Escribí un mensaje…',
  emptyText = 'Aún no hay mensajes. ¡Iniciá la conversación!'
}) {
  const [draft, setDraft] = useState('')
  const [editingMessageId, setEditingMessageId] = useState(null)
  const [editingContent, setEditingContent] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  async function handleSend(event) {
    event?.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed || actionLoading) {
      return
    }
    const result = await onSendMessage(trimmed)
    if (result) {
      setDraft('')
    }
  }

  function handleComposerKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  function startEditing(message) {
    onClearActionError?.()
    setEditingMessageId(message._id)
    setEditingContent(message.contenido || '')
  }

  function cancelEditing() {
    setEditingMessageId(null)
    setEditingContent('')
  }

  async function handleSaveEdit(event) {
    event.preventDefault()
    const trimmed = editingContent.trim()
    if (!trimmed || !editingMessageId || actionLoading) {
      return
    }
    const result = await onEditMessage(editingMessageId, trimmed)
    if (result) {
      cancelEditing()
    }
  }

  async function handleDelete(messageId) {
    if (actionLoading) return
    await onDeleteMessage(messageId)
  }

  return (
    <div className='message-thread'>
      <div className='message-thread__list'>
        {loading && messages.length === 0 && (
          <div
            className='message-skeletons'
            role='status'
            aria-live='polite'
            aria-busy='true'
          >
            <span className='sr-only'>Cargando mensajes…</span>
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <div className='message-skeleton' key={row} aria-hidden='true'>
                <span className='skeleton message-skeleton__avatar'></span>
                <span className='message-skeleton__body'>
                  <span className='message-skeleton__meta'>
                    <span className='skeleton message-skeleton__author'></span>
                    <span className='skeleton message-skeleton__time'></span>
                  </span>
                  <span className='skeleton message-skeleton__line'></span>
                  <span className='skeleton message-skeleton__line message-skeleton__line--short'></span>
                </span>
              </div>
            ))}
          </div>
        )}

        {loading && messages.length > 0 && (
          <div
            className='message-thread__progress'
            role='status'
            aria-label='Actualizando mensajes'
          ></div>
        )}

        {!loading && error && (
          <div className='message-thread__state'>
            <Alert type='error'>{error}</Alert>
            {onRetry && (
              <button type='button' className='message-thread__retry-btn' onClick={onRetry}>
                Reintentar
              </button>
            )}
          </div>
        )}

        {!loading && !error && messages.length === 0 && (
          <div className='message-thread__empty'>
            <p>{emptyText}</p>
          </div>
        )}

        {messages.length > 0 && !error && (
          <ul className='message-list'>
            {messages.map((message) => {
              const sender = extractSender(message)
              const isAuthor = Boolean(currentMemberId && sender.memberId && String(sender.memberId) === String(currentMemberId))
              const canEdit = isAuthor
              const canDelete = isAuthor || canModerate
              const isEditing = editingMessageId === message._id

              return (
                <li key={message._id} className='message-item'>
                  <div
                    className='message-item__avatar'
                    style={{ backgroundColor: getAvatarColor(sender.name) }}
                    aria-hidden='true'
                  >
                    {sender.name.charAt(0).toUpperCase()}
                  </div>

                  <div className='message-item__content-wrap'>
                    <div className='message-item__meta'>
                      <span className='message-item__author'>
                        {sender.name}
                        {isAuthor && <span className='message-item__you'>(Tú)</span>}
                      </span>
                      <span className='message-item__time'>
                        {formatMessageTime(message.fecha_creacion)}
                      </span>
                    </div>

                    {isEditing ? (
                      <form className='message-item__edit-form' onSubmit={handleSaveEdit}>
                        <textarea
                          className='message-item__edit-input'
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          maxLength={MAX_MESSAGE_LENGTH}
                          rows={2}
                          autoFocus
                        />
                        <div className='message-item__edit-actions'>
                          <button
                            type='button'
                            className='message-item__btn-cancel'
                            onClick={cancelEditing}
                            disabled={actionLoading}
                          >
                            Cancelar
                          </button>
                          <button
                            type='submit'
                            className='message-item__btn-save'
                            disabled={actionLoading || !editingContent.trim()}
                          >
                            {actionLoading && (
                              <span
                                className='spinner spinner--sm spinner--on-brand'
                                aria-hidden='true'
                              ></span>
                            )}
                            {actionLoading ? 'Guardando…' : 'Guardar'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className='message-item__text'>{message.contenido}</p>
                    )}
                  </div>

                  {!isEditing && (canEdit || canDelete) && (
                    <div className='message-item__actions'>
                      {canEdit && (
                        <button
                          type='button'
                          className='message-item__action-btn'
                          onClick={() => startEditing(message)}
                          title='Editar mensaje'
                          aria-label='Editar mensaje'
                          disabled={actionLoading}
                        >
                          <FaPen />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type='button'
                          className='message-item__action-btn message-item__action-btn--danger'
                          onClick={() => handleDelete(message._id)}
                          title='Eliminar mensaje'
                          aria-label='Eliminar mensaje'
                          disabled={actionLoading}
                        >
                          <FaTrash />
                        </button>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className='message-thread__composer-wrap'>
        {actionError && (
          <div className='message-thread__action-error'>
            <Alert type='error'>{actionError}</Alert>
          </div>
        )}
        <form className='message-composer' onSubmit={handleSend}>
          <textarea
            className='message-composer__input'
            placeholder={placeholder}
            value={draft}
            onChange={(e) => {
              if (actionError) onClearActionError?.()
              setDraft(e.target.value)
            }}
            onKeyDown={handleComposerKeyDown}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={2}
            disabled={loading}
          />
          <div className='message-composer__footer'>
            <span className='message-composer__hint'>
              Enter para enviar · Shift+Enter nueva línea
              {draft.length > 2500 ? ` · ${draft.length}/${MAX_MESSAGE_LENGTH}` : ''}
            </span>
            <button
              type='submit'
              className='message-composer__send-btn'
              disabled={!draft.trim() || actionLoading || loading}
              aria-label='Enviar mensaje'
            >
              {actionLoading ? (
                <span
                  className='spinner spinner--on-brand'
                  aria-hidden='true'
                ></span>
              ) : (
                <FaPaperPlane />
              )}
              <span>{actionLoading ? 'Enviando…' : 'Enviar'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default MessageThread
