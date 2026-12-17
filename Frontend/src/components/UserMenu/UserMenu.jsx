import React, { useEffect, useRef, useState } from 'react'
import {
  FaPenToSquare,
  FaRightFromBracket,
  FaUserSlash
} from 'react-icons/fa6'
import Avatar from '../Avatar/Avatar'
import './UserMenu.css'

function UserMenu({ user, onEditProfile, onLogout, onDeactivate }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const display_name = user?.name || user?.email || 'Usuario'

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    function handlePointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    menuRef.current?.querySelector('[role="menuitem"]')?.focus()

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  function handleAction(action) {
    setIsOpen(false)
    action?.()
  }

  return (
    <div className='user-menu' ref={containerRef}>
      <button
        ref={triggerRef}
        type='button'
        className='user-menu__trigger'
        aria-label='Abrir menú de usuario'
        aria-haspopup='menu'
        aria-expanded={isOpen}
        onClick={() => setIsOpen((previous) => !previous)}
      >
        <Avatar name={display_name} className='user-menu__avatar' color={null} />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          className='user-menu__dropdown'
          role='menu'
          aria-label='Opciones de usuario'
        >
          <div className='user-menu__identity'>
            <Avatar
              name={display_name}
              className='user-menu__avatar user-menu__avatar--large'
              color={null}
            />
            <span className='user-menu__identity-text'>
              <strong>{user?.name || 'Sin nombre'}</strong>
              <span>{user?.email || 'Sin correo'}</span>
            </span>
          </div>

          <div className='user-menu__divider' role='separator' />

          <button
            type='button'
            className='user-menu__item'
            role='menuitem'
            onClick={() => handleAction(onEditProfile)}
          >
            <FaPenToSquare aria-hidden='true' />
            Editar Perfil
          </button>

          <button
            type='button'
            className='user-menu__item'
            role='menuitem'
            onClick={() => handleAction(onLogout)}
          >
            <FaRightFromBracket aria-hidden='true' />
            Cerrar Sesión
          </button>

          <button
            type='button'
            className='user-menu__item user-menu__item--danger'
            role='menuitem'
            onClick={() => handleAction(onDeactivate)}
          >
            <FaUserSlash aria-hidden='true' />
            Desactivar cuenta
          </button>
        </div>
      )}
    </div>
  )
}

export default UserMenu
