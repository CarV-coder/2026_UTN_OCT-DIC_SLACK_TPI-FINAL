import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  FaCirclePlus,
  FaFaceSmile,
  FaFile,
  FaGift,
  FaImage,
  FaPaperPlane,
  FaVideo
} from 'react-icons/fa6'
import Alert from '../Alert/Alert'
import { MAX_UPLOAD_FILES, uploadFilesDirect } from '../../services/fileService'

const MAX_MESSAGE_LENGTH = 3000
const ACCEPTED_IMAGE_TYPES = '.jpg,.jpeg,.png,.webp,.gif'
const ACCEPTED_VIDEO_TYPES = '.mp4,.webm,.mov'
const ACCEPTED_FILE_TYPES = `.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,${ACCEPTED_IMAGE_TYPES},${ACCEPTED_VIDEO_TYPES}`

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

function SelectedFileIcon({ file }) {
  const kind = getAttachmentKind(file.type)

  if (kind === 'image') {
    return <FaImage aria-hidden='true' />
  }
  if (kind === 'video') {
    return <FaVideo aria-hidden='true' />
  }
  return <FaFile aria-hidden='true' />
}

/*
Estado del borrador aislado del hilo: escribir en el input solo re-renderiza
este componente, no la lista de mensajes.
*/
function MessageComposer({
  loading = false,
  actionLoading = false,
  actionError = null,
  onClearActionError,
  onSendMessage,
  placeholder = 'Escribí un mensaje…'
}) {
  const [draft, setDraft] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [uploadingFiles, setUploadingFiles] = useState(false)
  const [attachmentError, setAttachmentError] = useState(null)

  const inputRef = useRef(null)
  const fileInputRef = useRef(null)

  const selectedFilesSize = useMemo(
    () => selectedFiles.reduce((total, file) => total + (Number(file.size) || 0), 0),
    [selectedFiles]
  )

  useEffect(() => {
    const element = inputRef.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 176)}px`
  }, [draft])

  function openFilePicker(accept) {
    const input = fileInputRef.current
    if (!input) return
    input.accept = accept
    input.click()
  }

  function handleSelectFiles(event) {
    const picked = Array.from(event.target.files || [])
    event.target.value = ''
    if (picked.length === 0) return

    setAttachmentError(null)
    onClearActionError?.()

    if (selectedFiles.length + picked.length > MAX_UPLOAD_FILES) {
      setAttachmentError(`No puedes adjuntar más de ${MAX_UPLOAD_FILES} archivos por mensaje`)
      return
    }

    setSelectedFiles([...selectedFiles, ...picked])
  }

  function removeSelectedFile(index) {
    setAttachmentError(null)
    setSelectedFiles((current) => current.filter((_, i) => i !== index))
  }

  async function handleSend(event) {
    event?.preventDefault()
    const trimmed = draft.trim()
    if ((!trimmed && selectedFiles.length === 0) || actionLoading || uploadingFiles) {
      return
    }

    setAttachmentError(null)

    let uploadedAttachments = []
    if (selectedFiles.length > 0) {
      setUploadingFiles(true)
      try {
        uploadedAttachments = await uploadFilesDirect(selectedFiles)
      } catch (uploadError) {
        setAttachmentError(uploadError?.message || 'No se pudieron subir los archivos')
        setUploadingFiles(false)
        return
      }
      setUploadingFiles(false)
    }

    const result = await onSendMessage(trimmed, uploadedAttachments)
    if (result) {
      setDraft('')
      setSelectedFiles([])
    }
  }

  function handleComposerKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  return (
    <div className='message-thread__composer-wrap'>
      {(actionError || attachmentError) && (
        <div className='message-thread__action-error'>
          <Alert type='error'>{attachmentError || actionError}</Alert>
        </div>
      )}

      <form className='message-composer' onSubmit={handleSend}>
        <input
          ref={fileInputRef}
          className='message-composer__file-input'
          type='file'
          accept={ACCEPTED_FILE_TYPES}
          multiple
          onChange={handleSelectFiles}
          tabIndex={-1}
        />

        {selectedFiles.length > 0 && (
          <ul className='message-composer__attachments'>
            {selectedFiles.map((file, index) => (
              <li className='message-composer__attachment' key={`${file.name}-${file.size}-${index}`}>
                <span className='message-composer__attachment-icon'>
                  <SelectedFileIcon file={file} />
                </span>
                <span className='message-composer__attachment-name' title={file.name}>
                  {file.name}
                </span>
                <span className='message-composer__attachment-size'>
                  {formatFileSize(file.size)}
                </span>
                <button
                  type='button'
                  className='message-composer__attachment-remove'
                  onClick={() => removeSelectedFile(index)}
                  aria-label={`Quitar ${file.name}`}
                  title='Quitar archivo'
                  disabled={actionLoading || uploadingFiles}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className='message-composer__bar'>
          <button
            type='button'
            className='message-composer__add'
            onClick={() => openFilePicker(ACCEPTED_FILE_TYPES)}
            title='Adjuntar archivo, imagen o video'
            aria-label='Adjuntar archivo, imagen o video'
            disabled={loading || actionLoading || uploadingFiles}
          >
            <FaCirclePlus aria-hidden='true' />
          </button>

          <textarea
            ref={inputRef}
            className='message-composer__input'
            placeholder={placeholder}
            aria-label={placeholder}
            value={draft}
            onChange={(e) => {
              if (actionError) onClearActionError?.()
              if (attachmentError) setAttachmentError(null)
              setDraft(e.target.value)
            }}
            onKeyDown={handleComposerKeyDown}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={1}
            disabled={loading}
          />

          <div className='message-composer__tools'>
            <button
              type='button'
              className='message-composer__tool'
              disabled
              title='Regalo (próximamente)'
              aria-label='Regalo (próximamente)'
            >
              <FaGift aria-hidden='true' />
            </button>
            <button
              type='button'
              className='message-composer__tool message-composer__tool--gif'
              disabled
              title='GIF (próximamente)'
              aria-label='GIF (próximamente)'
            >
              GIF
            </button>
            <button
              type='button'
              className='message-composer__tool'
              disabled
              title='Emoji (próximamente)'
              aria-label='Emoji (próximamente)'
            >
              <FaFaceSmile aria-hidden='true' />
            </button>
            <button
              type='button'
              className='message-composer__tool'
              onClick={() => openFilePicker(ACCEPTED_VIDEO_TYPES)}
              title='Adjuntar video'
              aria-label='Adjuntar video'
              disabled={loading || actionLoading || uploadingFiles}
            >
              <FaVideo aria-hidden='true' />
            </button>
            <button
              type='button'
              className='message-composer__tool'
              onClick={() => openFilePicker(ACCEPTED_IMAGE_TYPES)}
              title='Adjuntar imagen'
              aria-label='Adjuntar imagen'
              disabled={loading || actionLoading || uploadingFiles}
            >
              <FaImage aria-hidden='true' />
            </button>

            <button
              type='submit'
              className='message-composer__send-btn'
              disabled={(!draft.trim() && selectedFiles.length === 0) || actionLoading || uploadingFiles || loading}
              aria-label='Enviar mensaje'
            >
              {actionLoading || uploadingFiles ? (
                <span className='spinner spinner--on-brand' aria-hidden='true'></span>
              ) : (
                <FaPaperPlane aria-hidden='true' />
              )}
              <span className='message-composer__send-label'>
                {uploadingFiles ? 'Subiendo…' : actionLoading ? 'Enviando…' : 'Enviar'}
              </span>
            </button>
          </div>
        </div>

        <div className='message-composer__footer'>
          <span className='message-composer__hint'>
            {selectedFiles.length > 0
              ? `${selectedFiles.length}/${MAX_UPLOAD_FILES} archivos · ${formatFileSize(selectedFilesSize)}`
              : 'Enter para enviar · Shift+Enter nueva línea'}
            {draft.length > 2500 ? ` · ${draft.length}/${MAX_MESSAGE_LENGTH}` : ''}
          </span>
        </div>
      </form>
    </div>
  )
}

export default MessageComposer
