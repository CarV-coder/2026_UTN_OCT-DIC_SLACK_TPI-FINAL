import React from 'react'
import { Link } from 'react-router'
import './LandingScreen.css'

/*
  Pantalla pública de bienvenida ("/").
  Se muestra a quien todavía no tiene sesión iniciada y ofrece los
  accesos a registro e inicio de sesión.
*/
function LandingScreen() {
  return (
    <main className='landing'>
      <div className='landing__bg' aria-hidden='true'>
        <div className='landing__stars landing__stars--far' />
        <div className='landing__stars landing__stars--mid' />
        <div className='landing__stars landing__stars--near' />
        <span className='landing__glow landing__glow--top' />
        <span className='landing__glow landing__glow--right' />
        <span className='landing__glow landing__glow--left' />
      </div>

      <section className='landing__hero'>
        <div className='landing__copy'>
          <h1 className='landing__title'>
            Un espacio de trabajo lleno de equipos y conversaciones
          </h1>
          <p className='landing__text'>
            Reuní a tu equipo en un solo lugar: canales por tema, mensajes
            directos y todo lo que necesitás para coordinarte y compartir ideas.
          </p>
        </div>

        <div className='landing__art' aria-hidden='true'>
          <span className='landing__ring landing__ring--outer' />
          <span className='landing__ring landing__ring--inner' />
          <span className='landing__core' />
          <span className='landing__mote landing__mote--one' />
          <span className='landing__mote landing__mote--two' />
          <span className='landing__mote landing__mote--three' />
        </div>
      </section>

      <div className='landing__actions'>
        <Link className='landing__button landing__button--light' to='/register'>
          Crear cuenta
        </Link>
        <Link className='landing__button landing__button--brand' to='/login'>
          Iniciar sesión
        </Link>
      </div>
    </main>
  )
}

export default LandingScreen
