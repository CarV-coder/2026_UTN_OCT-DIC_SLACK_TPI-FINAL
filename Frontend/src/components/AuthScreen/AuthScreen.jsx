import React from 'react'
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
      <div className='auth-bg' aria-hidden='true'>
        <div className='auth-stars auth-stars--far' />
        <div className='auth-stars auth-stars--mid' />
        <div className='auth-stars auth-stars--near' />
        <span className='auth-nebula auth-nebula--top' />
        <span className='auth-nebula auth-nebula--left' />
        <span className='auth-nebula auth-nebula--right' />
        <span className='auth-orbit auth-orbit--left' />
        <span className='auth-orbit auth-orbit--right' />
      </div>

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
