import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  useWorkspaceActions,
  useWorkspaceData,
  useWorkspaceSession
} from '../../contexts/WorkspaceContext'
import useRequest from '../../hooks/useRequest'
import Alert from '../Alert/Alert'
import ConfirmModal from '../ConfirmModal/ConfirmModal'
import FormButton from '../Form/FormButton'
import TextArea from '../Form/TextArea'
import TextField from '../Form/TextField'
import Modal from '../Modal/Modal'

const WORKSPACE_NAME_MAX = 30
const WORKSPACE_DESC_MAX = 255

function WorkspaceSettingsModal({ isOpen, onClose }) {
  const navigate = useNavigate()
  const { workspace } = useWorkspaceData()
  const { isOwner } = useWorkspaceSession()
  const {
    updateCurrentWorkspace,
    deleteCurrentWorkspace
  } = useWorkspaceActions()

  const {
    loading: saving,
    error: save_error,
    sendRequest: sendSave,
    reset: resetSave
  } = useRequest()
  const {
    loading: deleting,
    error: delete_error,
    sendRequest: sendDelete,
    reset: resetDelete
  } = useRequest()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [validationError, setValidationError] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [success, setSuccess] = useState(null)

  const busy = saving || deleting

  useEffect(() => {
    if (isOpen) {
      setName(workspace?.nombre || '')
      setDescription(workspace?.description || '')
      setValidationError(null)
      setConfirmDelete(false)
      setSuccess(null)
      resetSave()
      resetDelete()
    }
  }, [isOpen, workspace, resetSave, resetDelete])

  function handleClose() {
    if (!busy) {
      onClose?.()
    }
  }

  async function handleSave(event) {
    event.preventDefault()
    if (!name.trim()) {
      setValidationError('El nombre del workspace es requerido')
      return
    }

    setValidationError(null)
    setSuccess(null)
    resetDelete()
    const res = await sendSave((signal) =>
      updateCurrentWorkspace({ name, description }, signal)
    )
    if (res) {
      setSuccess('Workspace actualizado correctamente')
    }
  }

  async function handleDelete() {
    resetSave()
    setSuccess(null)
    const res = await sendDelete((signal) => deleteCurrentWorkspace(signal))
    if (res) {
      onClose()
      navigate('/home', { replace: true })
    }
  }

  const error = validationError || save_error

  function handleCloseConfirmDelete() {
    if (!deleting) {
      setConfirmDelete(false)
      resetDelete()
    }
  }

  return (
    <>
      <Modal isOpen={isOpen} onClose={handleClose} title='Configuración del workspace'>
        <form className='form-stack' onSubmit={handleSave}>
          <TextField
            name='workspace-name'
            label='Nombre del workspace:'
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (validationError) setValidationError(null)
            }}
            maxLength={WORKSPACE_NAME_MAX}
            required
          />
          <TextArea
            name='workspace-description'
            label='Descripción:'
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={WORKSPACE_DESC_MAX}
            rows={3}
          />
          {error && <Alert type='error'>{error}</Alert>}
          {success && <Alert type='success'>{success}</Alert>}
          <FormButton
            loading={saving}
            loadingText='Guardando…'
            disabled={deleting}
          >
            Guardar cambios
          </FormButton>
        </form>

        {isOwner && (
          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <button
              type='button'
              className='modal-btn-danger'
              style={{ width: '100%' }}
              onClick={() => {
                resetDelete()
                setConfirmDelete(true)
              }}
              disabled={busy}
            >
              Eliminar workspace
            </button>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={isOwner && confirmDelete}
        onClose={handleCloseConfirmDelete}
        onConfirm={handleDelete}
        title='Eliminar workspace'
        confirmLabel='Eliminar workspace'
        loadingLabel='Eliminando…'
        loading={deleting}
        error={delete_error}
      >
        <p>
          ¿Seguro? Se eliminarán todos los canales, miembros y mensajes de forma permanente.
        </p>
      </ConfirmModal>
    </>
  )
}

export default WorkspaceSettingsModal
