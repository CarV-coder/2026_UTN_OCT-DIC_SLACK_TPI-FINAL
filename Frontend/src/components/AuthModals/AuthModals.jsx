import React, { useEffect, useState } from 'react'
import useRequest from '../../hooks/useRequest'
import { forgotPassword, requestAccountReactivation, resendEmailVerification } from '../../services/authService'
import Alert from '../Alert/Alert'
import FormButton from '../Form/FormButton'
import TextField from '../Form/TextField'
import Modal from '../Modal/Modal'
import './AuthModals.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/*
  Modal compartido para acciones que solo necesitan el email del usuario
  (olvido de contraseña / reenvío de verificación). El formulario se resetea
  cada vez que el modal se abre y nunca precarga datos.
*/
function EmailActionModal({
  isOpen,
  onClose,
  title,
  description,
  submitLabel,
  loadingLabel,
  successFallback,
  request
}) {
  const [email, setEmail] = useState('')
  const [validationError, setValidationError] = useState(null)
  const { loading, response, error, sendRequest, reset } = useRequest()

  useEffect(() => {
    if (!isOpen) {
      return
    }

    setEmail('')
    setValidationError(null)
    reset()
  }, [isOpen, reset])

  function handleChange(event) {
    setEmail(event.target.value)
    if (validationError) {
      setValidationError(null)
    }
    if (error && !loading) {
      reset()
    }
  }

  function handleSubmit(event) {
    event.preventDefault()

    const trimmed_email = email.trim()

    if (!trimmed_email) {
      setValidationError('Ingresá tu correo electrónico')
      return
    }

    if (!EMAIL_REGEX.test(trimmed_email)) {
      setValidationError('Ingresá un correo electrónico válido')
      return
    }

    setValidationError(null)
    sendRequest((signal) => request(trimmed_email, signal))
  }

  function handleClose() {
    if (!loading) {
      onClose?.()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title}>
      <p className='auth-modal__intro'>{description}</p>
      <form className='form-stack' onSubmit={handleSubmit} noValidate>
        <TextField
          name='auth-email'
          label='Correo electrónico:'
          type='email'
          value={email}
          onChange={handleChange}
          autoComplete='email'
          maxLength={50}
          required
        />

        {(validationError || (error && !loading)) && (
          <Alert type='error'>{validationError || error}</Alert>
        )}

        <FormButton loading={loading} loadingText={loadingLabel}>
          {submitLabel}
        </FormButton>

        {response && !loading && (
          <Alert type='success'>
            {response.message || successFallback}
          </Alert>
        )}

        {response && !loading && (
          <button
            type='button'
            className='modal-btn-secondary auth-modal__close'
            onClick={handleClose}
          >
            Cerrar
          </button>
        )}
      </form>
    </Modal>
  )
}

export function ForgotPasswordModal({ isOpen, onClose }) {
  return (
    <EmailActionModal
      isOpen={isOpen}
      onClose={onClose}
      title='¿Olvidaste tu contraseña?'
      description='Ingresá tu correo y te enviaremos un enlace para restablecer tu contraseña.'
      submitLabel='Enviar correo'
      loadingLabel='Enviando…'
      successFallback='Si el correo está registrado, te enviamos un enlace de restablecimiento.'
      request={forgotPassword}
    />
  )
}

export function ResendEmailVerificationModal({ isOpen, onClose }) {
  return (
    <EmailActionModal
      isOpen={isOpen}
      onClose={onClose}
      title='Reenviar verificación'
      description='Ingresá tu correo y te enviaremos un nuevo enlace de verificación.'
      submitLabel='Reenviar correo'
      loadingLabel='Enviando…'
      successFallback='Si el correo está registrado, te enviamos un nuevo enlace de verificación.'
      request={resendEmailVerification}
    />
  )
}

export function ReactivateAccountModal({ isOpen, onClose }) {
  return (
    <EmailActionModal
      isOpen={isOpen}
      onClose={onClose}
      title='Reactivar cuenta'
      description='Ingresá el correo de tu cuenta desactivada y te enviaremos un enlace para reactivarla.'
      submitLabel='Enviar correo'
      loadingLabel='Enviando…'
      successFallback='Si el correo pertenece a una cuenta desactivada, te enviamos un enlace de reactivación.'
      request={requestAccountReactivation}
    />
  )
}
