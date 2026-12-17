import React from 'react'
import SpaceBackground from '../SpaceBackground/SpaceBackground'
import './AuthScreen.css'

/*
  Layout compartido para las pantallas que se abren desde un correo
  (verificación de email y restablecimiento de contraseña).

  Reproduce la estética de Landing/Login/Register: fondo con estrellas,
  nebulosas y aros animados, tarjeta oscura y acento blurple. No incluye
  logo: el detalle superior es un orbe decorativo.
*/
function AuthScreen({ variant = 'reset', title, subtitle, children, footer }) {
  return (
    <main className={`auth-screen auth-screen--${variant}`}>
      <SpaceBackground />

      <section className='auth-card' aria-labelledby='auth-title'>
        <span className='auth-orb' aria-hidden='true'>
          <span className='auth-orb__ring' />
          <span className='auth-orb__core' />
        </span>

        <h1 className='auth-title' id='auth-title'>
          {title}
        </h1>

        {subtitle && <p className='auth-subtitle'>{subtitle}</p>}

        {children}

        {footer && <div className='auth-footer'>{footer}</div>}
      </section>
    </main>
  )
}

export default AuthScreen
