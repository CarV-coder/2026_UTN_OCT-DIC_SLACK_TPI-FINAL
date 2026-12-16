import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  useWorkspaceActions,
  useWorkspaceData,
  useWorkspaceSession
} from '../../Contexts/WorkspaceContext'
import Alert from '../Alert/Alert'
import FormButton from '../Form/FormButton'
import TextArea from '../Form/TextArea'
import TextField from '../Form/TextField'
import Modal from '../Modal/Modal'

const CHANNEL_NAME_MAX = 30
const CHANNEL_DESC_MAX = 500
const WORKSPACE_NAME_MAX = 30
const WORKSPACE_DESC_MAX = 255

export function ChannelFormModal({
  isOpen,
  onClose,
  initialChannel = null,
  onSuccess
}) {
  const isEditMode = Boolean(initialChannel)
  const { createWorkspaceChannel, updateWorkspaceChannel } = useWorkspaceActions()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setName(initialChannel?.name || '')
      setDescription(initialChannel?.description || '')
      setError(null)
    }
  }, [isOpen, initialChannel])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!name.trim()) {
      setError('El nombre del canal es requerido')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const channel = isEditMode
        ? await updateWorkspaceChannel(initialChannel._id, { name, description })
        : await createWorkspaceChannel({ name, description })
      onSuccess?.(channel)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el canal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Editar canal' : 'Crear nuevo canal'}
    >
      <form className='form-stack' onSubmit={handleSubmit}>
        <TextField
          name='channel-name'
          label='Nombre del canal:'
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={CHANNEL_NAME_MAX}
          placeholder='ej: general'
          required
        />
        <TextArea
          name='channel-description'
          label='Descripción (opcional):'
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={CHANNEL_DESC_MAX}
          rows={3}
        />
        {error && <Alert type='error'>{error}</Alert>}
        <FormButton loading={loading} loadingText='Guardando…'>
          {isEditMode ? 'Guardar cambios' : 'Crear canal'}
        </FormButton>
      </form>
    </Modal>
  )
}

export function InviteMemberModal({ isOpen, onClose }) {
  const { inviteWorkspaceMember } = useWorkspaceActions()

  const [email, setEmail] = useState('')
  const [role, setRole] = useState('user')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setEmail('')
      setRole('user')
      setError(null)
      setSuccess(null)
    }
  }, [isOpen])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!email.trim()) {
      setError('Ingresá el correo del usuario a invitar')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      const res = await inviteWorkspaceMember({ email, role })
      setSuccess(res?.message || 'Invitación enviada correctamente')
      setEmail('')
    } catch (err) {
      setError(err.message || 'No se pudo enviar la invitación')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title='Invitar miembro al workspace'>
      <form className='form-stack' onSubmit={handleSubmit}>
        <TextField
          name='invite-email'
          label='Correo electrónico:'
          type='email'
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder='persona@ejemplo.com'
          required
        />
        <div className='form-field'>
          <label className='form-field__label' htmlFor='invite-role'>
            Rol:
          </label>
          <select
            id='invite-role'
            className='form-field__input'
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value='user'>Miembro</option>
            <option value='admin'>Administrador</option>
          </select>
        </div>
        {error && <Alert type='error'>{error}</Alert>}
        {success && <Alert type='success'>{success}</Alert>}
        <FormButton loading={loading} loadingText='Enviando invitación…'>
          Enviar invitación
        </FormButton>
      </form>
    </Modal>
  )
}

export function WorkspaceSettingsModal({ isOpen, onClose }) {
  const navigate = useNavigate()
  const { workspace } = useWorkspaceData()
  const { isOwner } = useWorkspaceSession()
  const {
    updateCurrentWorkspace,
    deleteCurrentWorkspace
  } = useWorkspaceActions()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setName(workspace?.nombre || '')
      setDescription(workspace?.description || '')
      setConfirmDelete(false)
      setError(null)
      setSuccess(null)
    }
  }, [isOpen, workspace])

  async function handleSave(event) {
    event.preventDefault()
    if (!name.trim()) {
      setError('El nombre del workspace es requerido')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)
    try {
      await updateCurrentWorkspace({ name, description })
      setSuccess('Workspace actualizado correctamente')
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el workspace')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await deleteCurrentWorkspace()
      onClose()
      navigate('/home', { replace: true })
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el workspace')
      setDeleting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title='Configuración del workspace'>
      <form className='form-stack' onSubmit={handleSave}>
        <TextField
          name='workspace-name'
          label='Nombre del workspace:'
          value={name}
          onChange={(e) => setName(e.target.value)}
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
        <FormButton loading={loading || deleting} loadingText='Guardando…'>
          Guardar cambios
        </FormButton>
      </form>

      {isOwner && (
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
          {!confirmDelete ? (
            <button
              type='button'
              className='modal-btn-danger'
              style={{ width: '100%' }}
              onClick={() => setConfirmDelete(true)}
            >
              Eliminar workspace
            </button>
          ) : (
            <div className='form-stack'>
              <Alert type='error'>
                ¿Seguro? Se eliminarán todos los canales, miembros y mensajes de forma permanente.
              </Alert>
              <div className='modal-actions'>
                <button
                  type='button'
                  className='modal-btn-secondary'
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                >
                  Cancelar
                </button>
                <button
                  type='button'
                  className='modal-btn-danger'
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting && (
                    <span className='spinner spinner--sm spinner--on-brand' aria-hidden='true'></span>
                  )}
                  {deleting ? 'Eliminando…' : 'Confirmar eliminación'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

export function ManageMemberModal({ isOpen, onClose, member }) {
  const { updateWorkspaceMemberRole, removeWorkspaceMember } = useWorkspaceActions()

  const [role, setRole] = useState('user')
  const [updatingRole, setUpdatingRole] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (isOpen && member) {
      setRole(member.rol === 'admin' ? 'admin' : 'user')
      setUpdatingRole(false)
      setRemoving(false)
      setConfirmRemove(false)
      setError(null)
    }
  }, [isOpen, member])

  if (!member) {
    return null
  }

  const memberName = member.fk_id_usuario?.nombre || member.fk_id_usuario?.email || 'Miembro'
  const busy = updatingRole || removing

  async function handleUpdateRole(event) {
    event.preventDefault()
    if (busy) return
    setUpdatingRole(true)
    setError(null)
    try {
      await updateWorkspaceMemberRole(member._id, role)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el rol')
    } finally {
      setUpdatingRole(false)
    }
  }

  async function handleRemove() {
    if (removing) return
    setRemoving(true)
    setError(null)
    try {
      await removeWorkspaceMember(member._id)
      setRemoving(false)
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo eliminar al miembro')
      setRemoving(false)
      setConfirmRemove(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Gestionar a ${memberName}`}>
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

        {error && <Alert type='error'>{error}</Alert>}

        <FormButton loading={updatingRole} loadingText='Actualizando…'>
          Actualizar rol
        </FormButton>

        {!confirmRemove ? (
          <button
            type='button'
            className='modal-btn-danger'
            onClick={() => {
              setError(null)
              setConfirmRemove(true)
            }}
            disabled={busy}
          >
            Eliminar del workspace
          </button>
        ) : (
          <div className='form-stack'>
            <Alert type='error'>
              ¿Seguro que querés eliminar a <strong>{memberName}</strong> del workspace?
              Perderá el acceso a todos los canales y mensajes.
            </Alert>
            <div className='modal-actions'>
              <button
                type='button'
                className='modal-btn-secondary'
                onClick={() => setConfirmRemove(false)}
                disabled={removing}
              >
                Cancelar
              </button>
              <button
                type='button'
                className='modal-btn-danger'
                onClick={handleRemove}
                disabled={removing}
              >
                {removing && (
                  <span className='spinner spinner--sm spinner--on-brand' aria-hidden='true'></span>
                )}
                {removing ? 'Eliminando…' : 'Confirmar eliminación'}
              </button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  )
}
