import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { FaEye, FaEyeSlash, FaCommentDots } from 'react-icons/fa6'
import useForm from '../../hooks/useForm'
import { login } from '../../services/authService'
import useRequest from '../../hooks/useRequest'
import Alert from '../../Components/Alert/Alert'
import {
  ForgotPasswordModal,
  ReactivateAccountModal,
  ResendEmailVerificationModal
} from '../../Components/AuthModals/AuthModals'
import { setAuthToken } from '../../utils/authToken'
import './LoginScreen.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function LoginScreen() {
  const initial_state = { email: '', password: '' }
  const navigate = useNavigate()
  const location = useLocation()

  const { formState, handleChangeInput } = useForm(initial_state)
  const { loading, response, error, sendRequest, reset } = useRequest()
  const [validationError, setValidationError] = useState(null)
  const [sessionNotice, setSessionNotice] = useState(() => location.state?.notice || null)
  const [showPassword, setShowPassword] = useState(false)
  const [activeModal, setActiveModal] = useState(null)

  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/home'

  function handleFieldChange(event) {
    handleChangeInput(event)
    if (validationError) {
      setValidationError(null)
    }
    if (sessionNotice) {
      setSessionNotice(null)
    }
    if (error && !loading) {
      reset()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSessionNotice(null)

    const trimmed_email = formState.email.trim()

    if (!trimmed_email || !formState.password) {
      setValidationError('Completá tu correo y contraseña')
      return
    }

    if (!EMAIL_REGEX.test(trimmed_email)) {
      setValidationError('Ingresá un correo electrónico válido')
      return
    }

    setValidationError(null)
    sendRequest((signal) => login(trimmed_email, formState.password, signal))
  }

  useEffect(() => {
    if (response?.data?.auth_token) {
      setAuthToken(response.data.auth_token)
      navigate(redirectTo, { replace: true })
    }
  }, [response, navigate, redirectTo])

  return (
    <main className='login-screen'>
      <div className='login-bg' aria-hidden='true'>
        <div className='login-stars login-stars--far' />
        <div className='login-stars login-stars--mid' />
        <div className='login-stars login-stars--near' />
        <span className='login-nebula login-nebula--top' />
        <span className='login-nebula login-nebula--left' />
        <span className='login-nebula login-nebula--right' />
        <span className='login-orbit login-orbit--left' />
        <span className='login-orbit login-orbit--right' />
      </div>

      <section className='login-card' aria-labelledby='login-title'>
        <div className='login-form-panel'>
          <h1 className='login-title' id='login-title'>
            ¡Hola de nuevo!
          </h1>
          <p className='login-subtitle'>¡Nos alegra mucho volver a verte!</p>

          <form className='login-form' onSubmit={handleSubmit} noValidate>
            <div className='login-field'>
              <label className='login-field__label' htmlFor='email'>
                Correo electrónico
                <span className='login-field__required'>*</span>
              </label>
              <input
                className='login-field__input'
                id='email'
                name='email'
                type='email'
                value={formState.email}
                onChange={handleFieldChange}
                autoComplete='email'
                maxLength={50}
                required
              />
            </div>

            <div className='login-field'>
              <label className='login-field__label' htmlFor='password'>
                Contraseña
                <span className='login-field__required'>*</span>
              </label>
              <div className='login-field__control'>
                <input
                  className='login-field__input login-field__input--password'
                  id='password'
                  name='password'
                  type={showPassword ? 'text' : 'password'}
                  value={formState.password}
                  onChange={handleFieldChange}
                  autoComplete='current-password'
                  required
                />
                <button
                  type='button'
                  className='login-field__toggle'
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                  aria-pressed={showPassword}
                  title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? (
                    <FaEyeSlash aria-hidden='true' />
                  ) : (
                    <FaEye aria-hidden='true' />
                  )}
                </button>
              </div>
            </div>

            <p className='login-forgot'>
              <button
                type='button'
                className='login-link-button'
                onClick={() => setActiveModal('forgot')}
              >
                ¿Has olvidado la contraseña?
              </button>
              <span aria-hidden='true'> · </span>
              <button
                type='button'
                className='login-link-button'
                onClick={() => setActiveModal('reactivate')}
              >
                ¿Desactivaste tu cuenta?
              </button>
            </p>

            {(sessionNotice || validationError || (error && !loading)) && (
              <Alert type='error'>
                {sessionNotice || validationError || error}
              </Alert>
            )}

            <button
              type='submit'
              className='login-submit'
              disabled={loading}
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <span
                    className='spinner spinner--sm spinner--on-brand'
                    aria-hidden='true'
                  />
                  Iniciando sesión…
                </>
              ) : (
                'Iniciar sesión'
              )}
            </button>
          </form>

          <p className='login-footer'>
            ¿Necesitas una cuenta? <Link to='/register'>Regístrate</Link>
            <span className='login-footer__mobile'>
              {' '}
              ·{' '}
              <button
                type='button'
                className='login-link-button'
                onClick={() => setActiveModal('resend')}
              >
                Reenviar verificación
              </button>
            </span>
          </p>
        </div>

        <aside className='login-side' aria-labelledby='login-side-title'>
          <span className='login-side__badge' aria-hidden='true'>
            <FaCommentDots />
          </span>
          <h2 className='login-side__title' id='login-side-title'>
            ¿Primera vez por acá?
          </h2>
          <p className='login-side__text'>
            Creá tu cuenta en segundos y empezá a coordinar con tu equipo en un
            solo lugar.
          </p>
          <Link className='login-side__cta' to='/register'>
            Crear cuenta
          </Link>
          <div className='login-side__links'>
            <button
              type='button'
              className='login-link-button'
              onClick={() => setActiveModal('resend')}
            >
              Reenviar verificación de correo
            </button>
            <Link to='/'>Volver al inicio</Link>
          </div>
        </aside>
      </section>

      <ForgotPasswordModal
        isOpen={activeModal === 'forgot'}
        onClose={() => setActiveModal(null)}
      />
      <ResendEmailVerificationModal
        isOpen={activeModal === 'resend'}
        onClose={() => setActiveModal(null)}
      />
      <ReactivateAccountModal
        isOpen={activeModal === 'reactivate'}
        onClose={() => setActiveModal(null)}
      />
    </main>
  )
}

export default LoginScreen
