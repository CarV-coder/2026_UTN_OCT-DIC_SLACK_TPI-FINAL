import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FaHashtag } from 'react-icons/fa6'
import Alert from '../Alert/Alert'
import ConfirmModal from '../ConfirmModal/ConfirmModal'
import MessageComposer from './MessageComposer'
import MessageItem from './MessageItem'
import './MessageThread.css'

function parseDate(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function formatDayLabel(dateString) {
  const date = parseDate(dateString)
  if (!date) return ''

  const today = new Date()
  if (isSameDay(date, today)) {
    return 'Hoy'
  }

  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (isSameDay(date, yesterday)) {
    return 'Ayer'
  }

  const label = date.toLocaleDateString('es-AR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })

  return label.charAt(0).toUpperCase() + label.slice(1)
}

function getDayKey(dateString) {
  const date = parseDate(dateString)
  if (!date) return ''
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

const NEAR_BOTTOM_THRESHOLD = 80

function isOwnMessage(message, currentMemberId) {
  if (!currentMemberId || !message) return false
  const member = message.fk_id_miembro || message.fk_id_emisor
  const member_id = member && typeof member === 'object' ? member._id : member
  return Boolean(member_id) && String(member_id) === String(currentMemberId)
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
  intro = null,
  conversationKey = null,
  placeholder = 'Escribí un mensaje…',
  emptyText = 'Aún no hay mensajes. ¡Iniciá la conversación!'
}) {
  const [editingMessageId, setEditingMessageId] = useState(null)
  const [message_to_delete, setMessageToDelete] = useState(null)
  const [show_jump_button, setShowJumpButton] = useState(false)

  const list_ref = useRef(null)
  const messagesEndRef = useRef(null)
  const is_near_bottom_ref = useRef(true)
  const has_scrolled_ref = useRef(false)
  const previous_conversation_ref = useRef(conversationKey)
  const previous_count_ref = useRef(messages.length)

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior })
    is_near_bottom_ref.current = true
    setShowJumpButton(false)
  }, [])

  const handleScroll = useCallback(() => {
    const list = list_ref.current
    if (!list) {
      return
    }
    const distance =
      list.scrollHeight - list.scrollTop - list.clientHeight
    const near_bottom = distance <= NEAR_BOTTOM_THRESHOLD
    is_near_bottom_ref.current = near_bottom
    if (near_bottom) {
      setShowJumpButton(false)
    }
  }, [])

  /*
    Scroll inteligente:
    - Al entrar a una conversación o cargar mensajes por primera vez, baja al final.
    - Si llega un mensaje nuevo, solo baja si el usuario está cerca del final o
      el mensaje es propio; si no, muestra el botón "Nuevos mensajes".
  */
  useEffect(() => {
    const conversation_changed =
      previous_conversation_ref.current !== conversationKey
    const previous_count = previous_count_ref.current
    previous_conversation_ref.current = conversationKey
    previous_count_ref.current = messages.length

    if (conversation_changed) {
      is_near_bottom_ref.current = true
      has_scrolled_ref.current = false
      setShowJumpButton(false)
    }

    if (messages.length === 0) {
      return
    }

    if (!has_scrolled_ref.current) {
      has_scrolled_ref.current = true
      scrollToBottom('auto')
      return
    }

    if (messages.length > previous_count) {
      const last_message = messages[messages.length - 1]
      const own = isOwnMessage(last_message, currentMemberId)
      if (conversation_changed || is_near_bottom_ref.current || own) {
        scrollToBottom('smooth')
      } else {
        setShowJumpButton(true)
      }
    }
  }, [messages, currentMemberId, conversationKey, scrollToBottom])

  const startEditing = useCallback((message_id) => {
    onClearActionError?.()
    setEditingMessageId(message_id)
  }, [onClearActionError])

  const cancelEditing = useCallback(() => {
    setEditingMessageId(null)
  }, [])

  const saveEdit = useCallback(async (message_id, contenido) => {
    if (actionLoading) {
      return
    }
    const result = await onEditMessage(message_id, contenido)
    if (result) {
      setEditingMessageId(null)
    }
  }, [actionLoading, onEditMessage])

  const requestDelete = useCallback((message_id) => {
    if (actionLoading) {
      return
    }
    onClearActionError?.()
    const target = messages.find((message) => message._id === message_id)
    setMessageToDelete(target || { _id: message_id })
  }, [actionLoading, messages, onClearActionError])

  const cancelDelete = useCallback(() => {
    if (actionLoading) {
      return
    }
    setMessageToDelete(null)
    onClearActionError?.()
  }, [actionLoading, onClearActionError])

  const confirmDelete = useCallback(async () => {
    if (actionLoading || !message_to_delete) {
      return
    }
    const result = await onDeleteMessage(message_to_delete._id)
    if (result) {
      setMessageToDelete(null)
    }
  }, [actionLoading, message_to_delete, onDeleteMessage])

  const message_rows = useMemo(() => (
    messages.map((message, index) => {
      const day_label = formatDayLabel(message.fecha_creacion)
      const previous_day_key = index > 0
        ? getDayKey(messages[index - 1].fecha_creacion)
        : null
      const show_day = Boolean(
        day_label && getDayKey(message.fecha_creacion) !== previous_day_key
      )

      return {
        message,
        show_day,
        day_label
      }
    })
  ), [messages])

  return (
    <div className='message-thread'>
      <div
        className='message-thread__list'
        ref={list_ref}
        onScroll={handleScroll}
      >
        {intro && !error && (
          <div className='message-intro'>
            <span className='message-intro__icon' aria-hidden='true'>
              {intro.icon || <FaHashtag />}
            </span>
            <h2 className='message-intro__title'>{intro.title}</h2>
            {intro.description && (
              <p className='message-intro__text'>{intro.description}</p>
            )}
          </div>
        )}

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
            {message_rows.map(({ message, show_day, day_label }) => (
              <MessageItem
                key={message._id}
                message={message}
                showDay={show_day}
                dayLabel={day_label}
                currentMemberId={currentMemberId}
                canModerate={canModerate}
                isEditing={editingMessageId === message._id}
                actionLoading={actionLoading}
                onStartEdit={startEditing}
                onCancelEdit={cancelEditing}
                onSaveEdit={saveEdit}
                onDelete={requestDelete}
              />
            ))}
          </ul>
        )}
        <div ref={messagesEndRef} />
      </div>

      {show_jump_button && (
        <button
          type='button'
          className='message-thread__jump'
          onClick={() => scrollToBottom('smooth')}
        >
          Nuevos mensajes
          <span aria-hidden='true'>↓</span>
        </button>
      )}

      <MessageComposer
        loading={loading}
        actionLoading={actionLoading}
        actionError={actionError}
        onClearActionError={onClearActionError}
        onSendMessage={onSendMessage}
        placeholder={placeholder}
      />

      <ConfirmModal
        isOpen={Boolean(message_to_delete)}
        onClose={cancelDelete}
        onConfirm={confirmDelete}
        title='Eliminar mensaje'
        confirmLabel='Eliminar mensaje'
        loadingLabel='Eliminando…'
        loading={actionLoading}
        error={actionError}
      >
        <p>
          ¿Seguro que querés eliminar este mensaje? Esta acción no se puede deshacer.
        </p>
      </ConfirmModal>
    </div>
  )
}

export default MessageThread
