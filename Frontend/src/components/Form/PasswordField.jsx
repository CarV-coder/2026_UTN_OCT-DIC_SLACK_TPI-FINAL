import React, { useId, useState } from 'react'
import { FaEye, FaEyeSlash } from 'react-icons/fa6'
import './Form.css'

/*
Campo de contraseña compartido por las pantallas de auth.
El markup y las clases siguen el prefijo BEM de cada pantalla:
  login-field | register-field | auth-field
  -> `${variant}`, `${variant}__label`, `${variant}__control`,
     `${variant}__input`, `${variant}__toggle`, `${variant}__required`
El toggle mostrar/ocultar maneja su propio estado.
*/
function PasswordField({
  name,
  label,
  value,
  onChange,
  variant = 'auth-field',
  autoComplete,
  required = false,
  id,
  ...props
}) {
  const generated_id = useId()
  const input_id = id || name || generated_id
  const [is_visible, setIsVisible] = useState(false)

  return (
    <div className={variant}>
      <label className={`${variant}__label`} htmlFor={input_id}>
        {label}
        {required && <span className={`${variant}__required`}>*</span>}
      </label>
      <div className={`${variant}__control`}>
        <input
          className={`${variant}__input ${variant}__input--password`}
          id={input_id}
          name={name}
          type={is_visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          {...props}
        />
        <button
          type='button'
          className={`${variant}__toggle`}
          onClick={() => setIsVisible((previous) => !previous)}
          aria-label={is_visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={is_visible}
          title={is_visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          {is_visible ? (
            <FaEyeSlash aria-hidden='true' />
          ) : (
            <FaEye aria-hidden='true' />
          )}
        </button>
      </div>
    </div>
  )
}

export default PasswordField
