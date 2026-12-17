import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FaHashtag } from 'react-icons/fa6'
import Alert from '../Alert/Alert'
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
  placeholder = 'Escribí un mensaje…',
  emptyText = 'Aún no hay mensajes. ¡Iniciá la conversación!'
}) {
  const [editingMessageId, setEditingMessageId] = useState(null)

  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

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

  const deleteMessage = useCallback(async (message_id) => {
    if (actionLoading) {
      return
    }
    await onDeleteMessage(message_id)
  }, [actionLoading, onDeleteMessage])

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
      <div className='message-thread__list'>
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
                onDelete={deleteMessage}
              />
            ))}
          </ul>
        )}
        <div ref={messagesEndRef} />
      </div>

      <MessageComposer
        loading={loading}
        actionLoading={actionLoading}
        actionError={actionError}
        onClearActionError={onClearActionError}
        onSendMessage={onSendMessage}
        placeholder={placeholder}
      />
    </div>
  )
}

export default MessageThread
