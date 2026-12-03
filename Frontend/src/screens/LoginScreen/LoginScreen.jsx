import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import useForm from '../../hooks/useForm'
import { login } from '../../services/authService'
import useRequest from '../../hooks/useRequest'
import TextField from '../../Components/Form/TextField'
import FormButton from '../../Components/Form/FormButton'
import Alert from '../../Components/Alert/Alert'
import { setAuthToken } from '../../utils/authToken'

function LoginScreen() {
    const initial_state = { email: '', password: '' }
    const { formState, handleChangeInput } = useForm(initial_state)
    const { loading, response, error, sendRequest } = useRequest()
    const [validationError, setValidationError] = useState(null)

    const navigate = useNavigate()
    const location = useLocation()
    const redirectTo = location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ''}`
        : '/'

    async function handleSubmit(event) {
        event.preventDefault()

        if (!formState.email.trim() || !formState.password) {
            setValidationError('Completá tu email y contraseña')
            return
        }

        setValidationError(null)
        sendRequest((signal) => login(formState.email, formState.password, signal))
    }

    useEffect(() => {
        if (response?.data?.auth_token) {
            setAuthToken(response.data.auth_token)
            navigate(redirectTo, { replace: true })
        }
    }, [response, navigate, redirectTo])

    return (
        <div className='form-screen'>
            <div className='form-card'>
                <img
                    className='form-logo'
                    alt='Slack'
                    height='26'
                    title='Slack'
                    src='https://a.slack-edge.com/bv1-13/slack_logo-97f7334.svg'
                />
                <h1 className='form-title'>Iniciar sesión</h1>
                <p className='form-subtitle'>Ingresá con tu cuenta para volver a trabajar</p>
                <form className='form-stack' onSubmit={handleSubmit}>
                    <TextField
                        name='email'
                        label='Email:'
                        type='email'
                        value={formState.email}
                        onChange={handleChangeInput}
                        autoComplete='email'
                        required
                    />
                    <TextField
                        name='password'
                        label='Password:'
                        type='password'
                        value={formState.password}
                        onChange={handleChangeInput}
                        autoComplete='current-password'
                        required
                    />
                    {(validationError || (error && !loading)) && (
                        <Alert type='error'>{validationError || error}</Alert>
                    )}

                    <FormButton loading={loading} loadingText='Iniciando sesión…'>Iniciar sesión</FormButton>

                    {response && !loading && (
                        <Alert type='success'>Inicio de sesión exitoso</Alert>
                    )}
                </form>
                <p className='form-footer'>
                    ¿Olvidaste tu contraseña? <Link to='/forgot-password'>Recuperala acá</Link>
                    <br />
                    ¿No recibiste el mail de verificación? <Link to='/resend-email-verification'>Reenviar verificación</Link>
                    <br />
                    ¿No tenés cuenta? <Link to='/register'>Registrate</Link>
                </p>
            </div>
        </div>
    )
}

export default LoginScreen
