import React, { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { FaCheck, FaEnvelope, FaTriangleExclamation } from 'react-icons/fa6'
import useRequest from '../../hooks/useRequest'
import { verifyEmail } from '../../services/authService'
import Alert from '../../Components/Alert/Alert'
import AuthScreen from '../../Components/AuthScreen/AuthScreen'

/*
Esta pantalla se abre desde el link del correo de verificacion.
El link trae el verification_token por querystring y aca lo enviamos a la API
para verificar la cuenta. Si se verifica bien, redirigimos a /login.
*/

function VerifyEmailScreen() {
  const [searchParams] = useSearchParams()
  const verification_token = searchParams.get('verification_token')
  const { loading, response, error, sendRequest } = useRequest()
  const navigate = useNavigate()

  useEffect(() => {
    if (verification_token) {
      sendRequest((signal) => verifyEmail(verification_token, signal))
    }
  }, [verification_token, sendRequest])

  useEffect(() => {
    if (response) {
      const timeout = setTimeout(() => navigate('/login', { replace: true }), 3000)
      return () => clearTimeout(timeout)
    }
  }, [response, navigate])

  const has_error = Boolean(error) || !verification_token
  const status = loading
    ? 'loading'
    : response
      ? 'success'
      : has_error
        ? 'error'
        : 'idle'

  const StatusIcon = response
    ? FaCheck
    : has_error
      ? FaTriangleExclamation
      : FaEnvelope

  return (
    <AuthScreen
      variant='verify'
      title='Verificación de email'
      subtitle='Estamos verificando tu cuenta, esperá un momento.'
      footer={
        <>
          Si no sos redirigido, <Link to='/login'>iniciá sesión acá</Link>
        </>
      }
    >
      <div className='auth-status'>
        <span
          className={`auth-status__badge auth-status__badge--${status}`}
          aria-hidden='true'
        >
          {loading ? (
            <span className='spinner spinner--lg' />
          ) : (
            <StatusIcon />
          )}
        </span>

        {loading && (
          <p className='auth-status__text'>Verificando tu email…</p>
        )}

        {!verification_token && (
          <Alert type='error'>
            No encontramos el token de verificación en el link.
          </Alert>
        )}

        {error && !loading && (
          <>
            <Alert type='error'>{error}</Alert>
            <p className='auth-status__text'>
              Si el enlace expiró, volvé a pedir un correo de verificación desde el inicio de sesión.
            </p>
          </>
        )}

        {response && !loading && (
          <Alert type='success'>
            ¡Email verificado con éxito! Te redirigimos a la página de inicio de
            sesión en unos segundos…
          </Alert>
        )}
      </div>
    </AuthScreen>
  )
}

export default VerifyEmailScreen
