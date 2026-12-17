import React, { useEffect, useState } from 'react'
import { useWorkspaceActions } from '../../contexts/WorkspaceContext'
import useRequest from '../../hooks/useRequest'
import Alert from '../Alert/Alert'
import ConfirmModal from '../ConfirmModal/ConfirmModal'
import FormButton from '../Form/FormButton'
import Modal from '../Modal/Modal'

function ManageMemberModal({ isOpen, onClose, member }) {
  const { updateWorkspaceMemberRole, removeWorkspaceMember } = useWorkspaceActions()

  const {
    loading: updatingRole,
    error: role_error,
    sendRequest: sendRole,
    reset: resetRole
  } = useRequest()
  const {
    loading: removing,
    error: remove_error,
    sendRequest: sendRemove,
    reset: resetRemove
  } = useRequest()

  const [role, setRole] = useState('user')
  const [confirmRemove, setConfirmRemove] = useState(false)

  useEffect(() => {
    if (isOpen && member) {
      setRole(member.rol === 'admin' ? 'admin' : 'user')
      setConfirmRemove(false)
      resetRole()
      resetRemove()
    }
  }, [isOpen, member, resetRole, resetRemove])

  if (!member) {
    return null
  }

  const memberName = member.fk_id_usuario?.nombre || member.fk_id_usuario?.email || 'Miembro'
  const busy = updatingRole || removing
  const error = role_error

  function handleClose() {
    if (!busy) {
      onClose?.()
    }
  }

  function handleCloseConfirmRemove() {
    if (!removing) {
      setConfirmRemove(false)
      resetRemove()
    }
  }

  async function handleUpdateRole(event) {
    event.preventDefault()
    if (busy) return
    resetRemove()
    const res = await sendRole((signal) =>
      updateWorkspaceMemberRole(member._id, role, signal)
    )
    if (res) {
      onClose()
    }
  }

  async function handleRemove() {
    if (busy) return
    resetRole()
    const res = await sendRemove((signal) => removeWorkspaceMember(member._id, signal))
    if (res) {
      onClose()
    }
  }

  return (
    <>
      <Modal isOpen={isOpen} onClose={handleClose} title={`Gestionar a ${memberName}`}>
        <form className='form-stack' onSubmit={handleUpdateRole}>
          <div className='form-field'>
            <label className='form-field__label' htmlFor='member-role-select'>
              Rol en el workspace:
            </label>
            <select
              id='member-role-select'
              className='form-field__input'
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={busy}
            >
              <option value='user'>Miembro</option>
              <option value='admin'>Administrador</option>
            </select>
          </div>

          {error && !busy && <Alert type='error'>{error}</Alert>}

          <FormButton loading={updatingRole} loadingText='Actualizando…' disabled={removing}>
            Actualizar rol
          </FormButton>

          <button
            type='button'
            className='modal-btn-danger'
            onClick={() => {
              resetRole()
              resetRemove()
              setConfirmRemove(true)
            }}
            disabled={busy}
          >
            Eliminar del workspace
          </button>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isOpen && confirmRemove}
        onClose={handleCloseConfirmRemove}
        onConfirm={handleRemove}
        title={`Eliminar a ${memberName} del workspace`}
        confirmLabel='Eliminar del workspace'
        loadingLabel='Eliminando…'
        loading={removing}
        error={remove_error}
      >
        <p>
          ¿Seguro que querés eliminar a <strong>{memberName}</strong> del workspace?
          Perderá el acceso a todos los canales y mensajes.
        </p>
      </ConfirmModal>
    </>
  )
}

export default ManageMemberModal
