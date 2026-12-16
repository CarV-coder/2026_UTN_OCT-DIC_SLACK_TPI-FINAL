import React from 'react'
import './Alert.css'

/*
  Mensaje inline de feedback para el usuario (errores del servidor,
  confirmaciones, avisos). Se renderiza en el flujo del formulario,
  no como modal.

  Uso:
    <Alert type="error">El correo ya esta registrado</Alert>
    <Alert type="success">Registro exitoso</Alert>
    <Alert type="error" action={<button ...>Reintentar</button>}>...</Alert>
*/
function Alert({ type = 'info', compact = false, action = null, className = '', children }) {
  const role = type === 'error' ? 'alert' : 'status'

  return (
    <div
      role={role}
      className={`alert alert--${type}${compact ? ' alert--compact' : ''}${className ? ` ${className}` : ''}`}
    >
      <div className='alert__content'>{children}</div>
      {action && <div className='alert__action'>{action}</div>}
    </div>
  )
}

export default Alert
