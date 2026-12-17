import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import useForm from '../../hooks/useForm'
import useRequest from '../../hooks/useRequest'
import { resetPassword } from '../../services/authService'
import Alert from '../../components/Alert/Alert'
import AuthScreen from '../../components/AuthScreen/AuthScreen'
import PasswordField from '../../components/Form/PasswordField'

const MIN_PASSWORD_LENGTH = 8
// bcrypt trunca a 72 bytes; el backend rechaza contraseñas más largas.
const MAX_PASSWORD_BYTES = 72
const INITIAL_STATE = { password: '', confirm_password: '' }

function getPasswordByteLength(value) {
  return new TextEncoder().encode(value).length
}

/*
Esta pantalla se abre desde el link del correo de restablecimiento.
El link trae el reset_token por querystring. El usuario ingresa su nueva
contrasena dos veces (para confirmar), validamos que coincidan y ahi
enviamos el token + la nueva password a la API.
*/

function ResetPasswordScreen() {
  const [searchParams] = useSearchParams()
  const reset_token = searchParams.get('reset_token')

  const { formState, handleChangeInput } = useForm(INITIAL_STATE)
  const { loading, response, error, sendRequest, reset } = useRequest()
  const [confirmation_error, setConfirmationError] = useState(null)
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()

    if (!formState.password || !formState.confirm_password) {
      setConfirmationError('Completá ambos campos de contraseña')
      return
    }

    if (formState.password.length < MIN_PASSWORD_LENGTH) {
      setConfirmationError(
        `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
      )
      return
    }

    if (getPasswordByteLength(formState.password) > MAX_PASSWORD_BYTES) {
      setConfirmationError(
        `La contraseña no puede superar los ${MAX_PASSWORD_BYTES} bytes`
      )
      return
    }

    //Los dos campos de contrasena deben ser identicos
    if (formState.password !== formState.confirm_password) {
      setConfirmationError('Las contraseñas no coinciden')
      return
    }

    setConfirmationError(null)
    sendRequest(
      (signal) => resetPassword(reset_token, formState.password, signal)
    )
  }

  function handleFieldChange(event) {
    handleChangeInput(event)
    if (confirmation_error) {
      setConfirmationError(null)
    }
    if (error && !loading) {
      reset()
    }
  }

  //Si el restablecimiento fue exitoso, esperamos un momento y redirigimos a /login
  useEffect(
    () => {
      if (response) {
        const timeout = setTimeout(() => navigate('/login'), 3000)
        return () => clearTimeout(timeout)
      }
    },
    [response, navigate]
  )

  return (
    <AuthScreen
      variant='reset'
      title='Restablecé tu contraseña'
      subtitle='Ingresá tu nueva contraseña para volver a acceder a tu cuenta.'
      footer={
        <>
          ¿No te llegó el mail? <Link to='/login'>Pedir un nuevo link</Link>
        </>
      }
    >
      {reset_token ? (
        <form className='auth-form' onSubmit={handleSubmit} noValidate>
          <PasswordField
            name='password'
            label='Nueva contraseña'
            variant='auth-field'
            value={formState.password}
            onChange={handleFieldChange}
            autoComplete='new-password'
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_BYTES}
            required
          />

          <PasswordField
            name='confirm_password'
            label='Confirmá tu contraseña'
            variant='auth-field'
            value={formState.confirm_password}
            onChange={handleFieldChange}
            autoComplete='new-password'
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_BYTES}
            required
          />

          {(confirmation_error || (error && !loading)) && (
            <Alert type='error'>{confirmation_error || error}</Alert>
          )}

          <button
            type='submit'
            className='auth-submit'
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <>
                <span
                  className='spinner spinner--sm spinner--on-brand'
                  aria-hidden='true'
                />
                Restableciendo…
              </>
            ) : (
              'Restablecer contraseña'
            )}
          </button>

          {response && !loading && (
            <Alert type='success'>
              ¡Contraseña restablecida con éxito! Te redirigimos a la página de
              inicio de sesión en unos segundos…
            </Alert>
          )}
        </form>
      ) : (
        <div className='auth-form'>
          <Alert type='error'>
            No encontramos el token de restablecimiento en el link. Pedí un
            nuevo correo desde la pantalla de inicio de sesión.
          </Alert>
        </div>
      )}
    </AuthScreen>
  )
}

export default ResetPasswordScreen
