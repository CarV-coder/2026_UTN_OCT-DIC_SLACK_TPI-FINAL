import React from 'react'
import { FaHashtag } from 'react-icons/fa6'
import './BrandLoader.css'

/*
  Pantalla de carga a pantalla completa.
  Reutiliza el lenguaje visual de la landing: fondo índigo con estrellas,
  glows blurple y el arte de anillos con un núcleo latiendo.
  Se usa mientras se cambia de espacio de trabajo y en la carga inicial.
*/
function BrandLoader({ label = 'Cargando espacio de trabajo…' }) {
  return (
    <div
      className='brand-loader'
      role='status'
      aria-live='polite'
      aria-busy='true'
    >
      <div className='brand-loader__bg' aria-hidden='true'>
        <div className='brand-loader__stars brand-loader__stars--far' />
        <div className='brand-loader__stars brand-loader__stars--mid' />
        <div className='brand-loader__stars brand-loader__stars--near' />
        <span className='brand-loader__glow brand-loader__glow--top' />
        <span className='brand-loader__glow brand-loader__glow--right' />
        <span className='brand-loader__glow brand-loader__glow--left' />
      </div>

      <div className='brand-loader__content'>
        <div className='brand-loader__art' aria-hidden='true'>
          <span className='brand-loader__ring brand-loader__ring--outer' />
          <span className='brand-loader__ring brand-loader__ring--inner' />
          <span className='brand-loader__core'>
            <FaHashtag />
          </span>
          <span className='brand-loader__mote brand-loader__mote--one' />
          <span className='brand-loader__mote brand-loader__mote--two' />
          <span className='brand-loader__mote brand-loader__mote--three' />
        </div>

        <p className='brand-loader__label'>{label}</p>
      </div>
    </div>
  )
}

export default BrandLoader
