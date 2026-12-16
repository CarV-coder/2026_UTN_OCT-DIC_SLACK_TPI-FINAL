import React, { useState } from 'react'
import { Link } from 'react-router'
import { FaEye, FaEyeSlash } from 'react-icons/fa6'
import useForm from '../../hooks/useForm'
import useRequest from '../../hooks/useRequest'
import { register } from '../../services/authService'
import Alert from '../../Components/Alert/Alert'
import './RegisterScreen.css'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_NAME_LENGTH = 2
const MIN_PASSWORD_LENGTH = 8
// bcrypt trunca a 72 bytes; el backend rechaza contraseñas más largas.
const MAX_PASSWORD_BYTES = 72
const INITIAL_STATE = { name: '', email: '', password: '' }

function getPasswordByteLength(value) {
  return new TextEncoder().encode(value).length
}

function RegisterScreen() {
  const { formState, handleChangeInput, resetForm } = useForm(INITIAL_STATE)
  const { loading, response, error, sendRequest, reset } = useRequest()
  const [validationError, setValidationError] = useState(null)
  const [showPassword, setShowPassword] = useState(false)

  function handleFieldChange(event) {
    handleChangeInput(event)
    if (validationError) {
      setValidationError(null)
    }
    if (error && !loading) {
      reset()
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const trimmed_name = formState.name.trim()
    const trimmed_email = formState.email.trim()

    if (!trimmed_name || !trimmed_email || !formState.password) {
      setValidationError('Completá todos los campos')
      return
    }

    if (trimmed_name.length < MIN_NAME_LENGTH) {
      setValidationError(`El nombre debe tener al menos ${MIN_NAME_LENGTH} caracteres`)
      return
    }

    if (!EMAIL_REGEX.test(trimmed_email)) {
      setValidationError('Ingresá un correo electrónico válido')
      return
    }

    if (formState.password.length < MIN_PASSWORD_LENGTH) {
      setValidationError(
        `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
      )
      return
    }

    if (getPasswordByteLength(formState.password) > MAX_PASSWORD_BYTES) {
      setValidationError(
        `La contraseña no puede superar los ${MAX_PASSWORD_BYTES} bytes`
      )
      return
    }

    setValidationError(null)
    const res = await sendRequest((signal) =>
      register(trimmed_name, trimmed_email, formState.password, signal)
    )
    if (res) {
      resetForm()
      setShowPassword(false)
    }
  }

  return (
    <main className='register-screen'>
      <div className='register-bg' aria-hidden='true'>
        <div className='register-stars register-stars--far' />
        <div className='register-stars register-stars--mid' />
        <div className='register-stars register-stars--near' />
        <span className='register-nebula register-nebula--top' />
        <span className='register-nebula register-nebula--left' />
        <span className='register-nebula register-nebula--right' />
        <span className='register-orbit register-orbit--left' />
        <span className='register-orbit register-orbit--right' />
      </div>

      <section className='register-card' aria-labelledby='register-title'>
        <h1 className='register-title' id='register-title'>
          Crear una cuenta
        </h1>

        <form className='register-form' onSubmit={handleSubmit} noValidate>
          <div className='register-field'>
            <label className='register-field__label' htmlFor='email'>
              Correo electrónico
              <span className='register-field__required'>*</span>
            </label>
            <input
              className='register-field__input'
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

          <div className='register-field'>
            <label className='register-field__label' htmlFor='name'>
              Nombre de visualización
              <span className='register-field__required'>*</span>
            </label>
            <input
              className='register-field__input'
              id='name'
              name='name'
              type='text'
              value={formState.name}
              onChange={handleFieldChange}
              autoComplete='name'
              maxLength={50}
              required
            />
          </div>

          <div className='register-field'>
            <label className='register-field__label' htmlFor='password'>
              Contraseña
              <span className='register-field__required'>*</span>
            </label>
            <div className='register-field__control'>
              <input
                className='register-field__input register-field__input--password'
                id='password'
                name='password'
                type={showPassword ? 'text' : 'password'}
                value={formState.password}
                onChange={handleFieldChange}
                autoComplete='new-password'
                minLength={MIN_PASSWORD_LENGTH}
                maxLength={MAX_PASSWORD_BYTES}
                required
              />
              <button
                type='button'
                className='register-field__toggle'
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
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

          {(validationError || (error && !loading)) && (
            <Alert type='error'>{validationError || error}</Alert>
          )}
          {response && !loading && (
            <Alert type='success'>
              Registro exitoso, revisá tu correo electrónico para verificar la cuenta.
            </Alert>
          )}

          <button
            type='submit'
            className='register-submit'
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <>
                <span
                  className='spinner spinner--sm spinner--on-brand'
                  aria-hidden='true'
                />
                Creando cuenta…
              </>
            ) : (
              'Crear cuenta'
            )}
          </button>
        </form>

        <p className='register-footer'>
          ¿Ya tienes una cuenta? <Link to='/login'>Inicia sesión</Link>
        </p>
      </section>
    </main>
  )
}

export default RegisterScreen
