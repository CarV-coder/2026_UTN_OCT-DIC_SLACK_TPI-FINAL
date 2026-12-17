import React, { useEffect, useRef, useState } from 'react'
import {
  FaFile,
  FaImage,
  FaPen,
  FaTrash,
  FaVideo
} from 'react-icons/fa6'
import Avatar from '../Avatar/Avatar'

const MAX_MESSAGE_LENGTH = 3000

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

function formatClock(date) {
  return date.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

function formatMessageTime(dateString) {
  const date = parseDate(dateString)
  if (!date) return ''

  const today = new Date()
  if (isSameDay(date, today)) {
    return `hoy a las ${formatClock(date)}`
  }

  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (isSameDay(date, yesterday)) {
    return `ayer a las ${formatClock(date)}`
  }

  return `${date.toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })} ${formatClock(date)}`
}

function formatFullDate(dateString) {
  const date = parseDate(dateString)
  if (!date) return ''
  return date.toLocaleString('es-AR', {
    dateStyle: 'long',
    timeStyle: 'short'
  })
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getAttachmentKind(type = '') {
  if (type.startsWith('image/')) return 'image'
  if (type.startsWith('video/')) return 'video'
  return 'file'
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

const MessageAttachments = React.memo(function MessageAttachments({ attachments = [] }) {
  if (!attachments.length) return null

  return (
    <ul className='message-item__attachments'>
      {attachments.map((attachment) => {
        const kind = getAttachmentKind(attachment.type)
        const label = `${attachment.name || 'Archivo'}${attachment.size ? ` (${formatFileSize(attachment.size)})` : ''}`
        const file_meta = attachment.size
          ? formatFileSize(attachment.size)
          : attachment.format?.toUpperCase() || 'Archivo'

        return (
          <li className='message-attachment' key={attachment._id || attachment.publicId || attachment.url}>
            {kind === 'image' ? (
              <a
                className='message-attachment__media-link'
                href={attachment.url}
                target='_blank'
                rel='noreferrer'
                title={label}
              >
                <img
                  className='message-attachment__image'
                  src={attachment.url}
                  alt={attachment.name || 'Imagen adjunta'}
                  loading='lazy'
                  decoding='async'
                />
              </a>
            ) : kind === 'video' ? (
              <video
                className='message-attachment__video'
                src={attachment.url}
                controls
                playsInline
                preload='metadata'
              >
                Tu navegador no puede reproducir este video.
              </video>
            ) : (
              <a
                className='message-attachment__file'
                href={attachment.url}
                target='_blank'
                rel='noreferrer'
                download={attachment.name || undefined}
                title={label}
              >
                <span className='message-attachment__file-icon' aria-hidden='true'>
                  <FaFile />
                </span>
                <span className='message-attachment__details'>
                  <span className='message-attachment__name'>{attachment.name || 'Archivo'}</span>
                  <span className='message-attachment__size'>{file_meta}</span>
                </span>
              </a>
            )}
          </li>
        )
      })}
    </ul>
  )
})

function MessageItem({
  message,
  showDay = false,
  dayLabel = '',
  currentMemberId = null,
  canModerate = false,
  isEditing = false,
  actionLoading = false,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDelete
}) {
  const [edit_content, setEditContent] = useState(message.contenido || '')
  const edit_button_ref = useRef(null)
  const was_editing_ref = useRef(isEditing)

  useEffect(() => {
    if (isEditing) {
      setEditContent(message.contenido || '')
    }
  }, [isEditing, message.contenido])

  // Al cancelar o guardar la edición, devolvemos el foco al botón de editar.
  useEffect(() => {
    if (was_editing_ref.current && !isEditing) {
      edit_button_ref.current?.focus()
    }
    was_editing_ref.current = isEditing
  }, [isEditing])

  const sender = extractSender(message)
  const isAuthor = Boolean(
    currentMemberId &&
    sender.memberId &&
    String(sender.memberId) === String(currentMemberId)
  )
  const canEdit = isAuthor
  const canDelete = isAuthor || canModerate

  async function handleSaveEdit(event) {
    event.preventDefault()
    const trimmed = edit_content.trim()
    if (!trimmed || actionLoading) {
      return
    }
    await onSaveEdit(message._id, trimmed)
  }

  return (
    <React.Fragment>
      {showDay && (
        <li className='message-day'>
          <span>{dayLabel}</span>
        </li>
      )}

      <li className='message-item'>
        <Avatar name={sender.name} className='message-item__avatar' />

        <div className='message-item__content-wrap'>
          <div className='message-item__meta'>
            <span className='message-item__author'>
              {sender.name}
              {isAuthor && <span className='message-item__you'>(tú)</span>}
            </span>
            <time
              className='message-item__time'
              dateTime={message.fecha_creacion || undefined}
              title={formatFullDate(message.fecha_creacion)}
            >
              {formatMessageTime(message.fecha_creacion)}
            </time>
          </div>

          {isEditing ? (
            <form className='message-item__edit-form' onSubmit={handleSaveEdit}>
              <textarea
                className='message-item__edit-input'
                aria-label='Editar mensaje'
                value={edit_content}
                onChange={(e) => setEditContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault()
                    onCancelEdit()
                  }
                }}
                maxLength={MAX_MESSAGE_LENGTH}
                rows={2}
                autoFocus
              />
              <div className='message-item__edit-actions'>
                <button
                  type='button'
                  className='message-item__btn-cancel'
                  onClick={onCancelEdit}
                  disabled={actionLoading}
                >
                  Cancelar
                </button>
                <button
                  type='submit'
                  className='message-item__btn-save'
                  disabled={actionLoading || !edit_content.trim()}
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
          ) : message.contenido ? (
            <p className='message-item__text'>{message.contenido}</p>
          ) : null}

          <MessageAttachments attachments={message.attachments || []} />
        </div>

        {!isEditing && (canEdit || canDelete) && (
          <div className='message-item__actions'>
            {canEdit && (
              <button
                ref={edit_button_ref}
                type='button'
                className='message-item__action-btn'
                onClick={() => onStartEdit(message._id)}
                title='Editar mensaje'
                aria-label='Editar mensaje'
                disabled={actionLoading}
              >
                <FaPen aria-hidden='true' />
              </button>
            )}
            {canDelete && (
              <button
                type='button'
                className='message-item__action-btn message-item__action-btn--danger'
                onClick={() => onDelete(message._id)}
                title='Eliminar mensaje'
                aria-label='Eliminar mensaje'
                disabled={actionLoading}
              >
                <FaTrash aria-hidden='true' />
              </button>
            )}
          </div>
        )}
      </li>
    </React.Fragment>
  )
}

export default React.memo(MessageItem)
