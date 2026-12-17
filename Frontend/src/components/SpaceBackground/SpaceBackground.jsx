import React from 'react'
import './SpaceBackground.css'

/*
Fondo espacial compartido por las pantallas públicas, Home, Auth y el loader.
- variant='orbit' (por defecto): estrellas + nebulosas + aros (login, registro, auth).
- variant='glow': estrellas + halos blurple (landing, home, brand loader).
*/
function SpaceBackground({ variant = 'orbit', className = '' }) {
  const classes = ['space-bg', `space-bg--${variant}`, className]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} aria-hidden='true'>
      <div className='space-bg__stars space-bg__stars--far' />
      <div className='space-bg__stars space-bg__stars--mid' />
      <div className='space-bg__stars space-bg__stars--near' />

      {variant === 'glow' ? (
        <>
          <span className='space-bg__glow space-bg__glow--top' />
          <span className='space-bg__glow space-bg__glow--right' />
          <span className='space-bg__glow space-bg__glow--left' />
        </>
      ) : (
        <>
          <span className='space-bg__nebula space-bg__nebula--top' />
          <span className='space-bg__nebula space-bg__nebula--left' />
          <span className='space-bg__nebula space-bg__nebula--right' />
          <span className='space-bg__orbit space-bg__orbit--left' />
          <span className='space-bg__orbit space-bg__orbit--right' />
        </>
      )}
    </div>
  )
}

export default SpaceBackground
