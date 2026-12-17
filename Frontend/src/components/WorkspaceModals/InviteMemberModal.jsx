import React, { useEffect, useState } from 'react'
import { useWorkspaceActions } from '../../contexts/WorkspaceContext'
import useRequest from '../../hooks/useRequest'
import Alert from '../Alert/Alert'
import FormButton from '../Form/FormButton'
import TextField from '../Form/TextField'
import Modal from '../Modal/Modal'

function InviteMemberModal({ isOpen, onClose }) {
  const { inviteWorkspaceMember } = useWorkspaceActions()
  const { loading, error, sendRequest, reset } = useRequest()

  const [email, setEmail] = useState('')
  const [role, setRole] = useState('user')
  const [validationError, setValidationError] = useState(null)
  const [success, setSuccess] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setEmail('')
      setRole('user')
      setValidationError(null)
      setSuccess(null)
      reset()
    }
  }, [isOpen, reset])

  function handleClose() {
    if (!loading) {
      onClose?.()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!email.trim()) {
      setValidationError('Ingresá el correo del usuario a invitar')
      return
    }

    setValidationError(null)
    setSuccess(null)
    const res = await sendRequest((signal) =>
      inviteWorkspaceMember({ email, role }, signal)
    )

    if (res) {
      setSuccess(res?.message || 'Invitación enviada correctamente')
      setEmail('')
    }
  }

  function handleFieldChange(setter) {
    return (event) => {
      setter(event.target.value)
      if (validationError) setValidationError(null)
      if (error && !loading) reset()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title='Invitar miembro al workspace'>
      <form className='form-stack' onSubmit={handleSubmit}>
        <TextField
          name='invite-email'
          label='Correo electrónico:'
          type='email'
          value={email}
          onChange={handleFieldChange(setEmail)}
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
            onChange={handleFieldChange(setRole)}
          >
            <option value='user'>Miembro</option>
            <option value='admin'>Administrador</option>
          </select>
        </div>
        {(validationError || (error && !loading)) && (
          <Alert type='error'>{validationError || error}</Alert>
        )}
        {success && <Alert type='success'>{success}</Alert>}
        <FormButton loading={loading} loadingText='Enviando invitación…'>
          Enviar invitación
        </FormButton>
      </form>
    </Modal>
  )
}

export default InviteMemberModal
