import React, { useEffect, useState } from 'react'
import { FaTriangleExclamation } from 'react-icons/fa6'
import useRequest from '../../hooks/useRequest'
import {
  deactivateUserAccount,
  updateUserProfile
} from '../../services/userService'
import Alert from '../Alert/Alert'
import FormButton from '../Form/FormButton'
import TextField from '../Form/TextField'
import Modal from '../Modal/Modal'
import './ProfileModals.css'

const PROFILE_NAME_MIN = 2
const PROFILE_NAME_MAX = 50

export function EditProfileModal({ isOpen, onClose, user, onUpdated }) {
  const [name, setName] = useState('')
  const [validationError, setValidationError] = useState(null)
  const { loading, error, sendRequest, reset } = useRequest()

  useEffect(() => {
    if (!isOpen) {
      return
    }

    setName(user?.name || '')
    setValidationError(null)
    reset()
  }, [isOpen, user?.name, reset])

  function handleChange(event) {
    setName(event.target.value)
    if (validationError) {
      setValidationError(null)
    }
    if (error && !loading) {
      reset()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const trimmed_name = name.trim()

    if (!trimmed_name) {
      setValidationError('Ingresá tu nombre')
      return
    }

    if (trimmed_name.length < PROFILE_NAME_MIN) {
      setValidationError(
        `El nombre debe tener al menos ${PROFILE_NAME_MIN} caracteres`
      )
      return
    }

    if (trimmed_name.length > PROFILE_NAME_MAX) {
      setValidationError(`El nombre no puede superar los ${PROFILE_NAME_MAX} caracteres`)
      return
    }

    if (!user?.id) {
      setValidationError('No pudimos identificar tu cuenta')
      return
    }

    if (trimmed_name === (user.name || '').trim()) {
      onClose?.()
      return
    }

    setValidationError(null)
    const result = await sendRequest((signal) =>
      updateUserProfile(user.id, trimmed_name, signal)
    )

    if (result?.data?.user) {
      onUpdated?.(result.data.user)
      onClose?.()
    }
  }

  function handleClose() {
    if (!loading) {
      onClose?.()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title='Editar perfil'>
      <p className='profile-modal__intro'>
        Actualizá el nombre que se muestra en tu cuenta. El cambio se guarda en
        tu perfil.
      </p>

      <form className='form-stack' onSubmit={handleSubmit} noValidate>
        <TextField
          name='profile-name'
          label='Nombre:'
          value={name}
          onChange={handleChange}
          autoComplete='name'
          maxLength={PROFILE_NAME_MAX}
          required
        />

        {user?.email && (
          <p className='profile-modal__email'>
            Correo: <strong>{user.email}</strong>
          </p>
        )}

        {(validationError || (error && !loading)) && (
          <Alert type='error'>{validationError || error}</Alert>
        )}

        <div className='modal-actions'>
          <button
            type='button'
            className='modal-btn-secondary'
            onClick={handleClose}
            disabled={loading}
          >
            Cancelar
          </button>
          <FormButton loading={loading} loadingText='Guardando…'>
            Guardar cambios
          </FormButton>
        </div>
      </form>
    </Modal>
  )
}

export function DeactivateAccountModal({
  isOpen,
  onClose,
  user,
  onDeactivated
}) {
  const { loading, error, sendRequest, reset } = useRequest()

  useEffect(() => {
    if (isOpen) {
      reset()
    }
  }, [isOpen, reset])

  async function handleConfirm() {
    if (!user?.id) {
      return
    }

    const result = await sendRequest((signal) =>
      deactivateUserAccount(user.id, signal)
    )

    if (result?.ok) {
      onDeactivated?.()
    }
  }

  function handleClose() {
    if (!loading) {
      onClose?.()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title='Desactivar cuenta'>
      <div className='profile-modal__warning'>
        <FaTriangleExclamation aria-hidden='true' />
        <p>
          Esta acción desactiva tu cuenta y cierra tu sesión. Si querés volver
          más adelante, podés solicitar la reactivación desde el inicio de sesión.
        </p>
      </div>

      {user?.email && (
        <p className='profile-modal__email'>
          Cuenta: <strong>{user.email}</strong>
        </p>
      )}

      {error && !loading && <Alert type='error'>{error}</Alert>}

      <div className='modal-actions'>
        <button
          type='button'
          className='modal-btn-secondary'
          onClick={handleClose}
          disabled={loading}
        >
          Cancelar
        </button>
        <button
          type='button'
          className='modal-btn-danger'
          onClick={handleConfirm}
          disabled={loading}
          aria-busy={loading}
        >
          {loading ? (
            <>
              <span
                className='spinner spinner--sm spinner--on-brand'
                aria-hidden='true'
              />
              Desactivando…
            </>
          ) : (
            'Desactivar cuenta'
          )}
        </button>
      </div>
    </Modal>
  )
}
