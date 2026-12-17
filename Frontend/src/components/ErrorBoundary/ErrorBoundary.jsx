import React from 'react'
import './ErrorBoundary.css'

/*
Límite de errores de React.
- `variant='page'` ocupa toda la pantalla (boundary global).
- `variant='inline'` se adapta a un contenedor (p. ej. el workspace).
- `resetKey`: cuando cambia, limpia el error (navegación / cambio de workspace).
- "Reintentar" vuelve a montar los hijos.
*/
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { has_error: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { has_error: true, error }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary capturó un error:', error, info)
  }

  componentDidUpdate(previous_props) {
    if (
      this.state.has_error &&
      previous_props.resetKey !== this.props.resetKey
    ) {
      this.setState({ has_error: false, error: null })
    }
  }

  handleRetry = () => {
    this.setState({ has_error: false, error: null })
    this.props.onRetry?.()
  }

  render() {
    if (!this.state.has_error) {
      return this.props.children
    }

    const {
      variant = 'page',
      title = 'Algo salió mal',
      message = 'Ocurrió un error inesperado. Podés reintentar o volver al inicio.',
      showHomeLink = true
    } = this.props

    return (
      <div
        className={`error-boundary${variant === 'inline' ? ' error-boundary--inline' : ''}`}
        role='alert'
      >
        <div className='error-boundary__card'>
          <h2 className='error-boundary__title'>{title}</h2>
          <p className='error-boundary__message'>{message}</p>
          {import.meta.env.DEV && this.state.error?.message && (
            <p className='error-boundary__detail'>{this.state.error.message}</p>
          )}
          <div className='error-boundary__actions'>
            <button
              type='button'
              className='error-boundary__retry'
              onClick={this.handleRetry}
            >
              Reintentar
            </button>
            {showHomeLink && (
              <a className='error-boundary__home' href='/home'>
                Volver al inicio
              </a>
            )}
          </div>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
