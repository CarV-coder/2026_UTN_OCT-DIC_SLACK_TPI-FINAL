import React, { useEffect, useRef, useState } from 'react'
import {
  FaPenToSquare,
  FaRightFromBracket,
  FaUserSlash
} from 'react-icons/fa6'
import './UserMenu.css'

function getInitials(value) {
  const clean_value = (value || '').trim()
  if (!clean_value) {
    return '?'
  }

  const parts = clean_value.split(/\s+/).filter(Boolean)
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }

  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
}

function UserMenu({ user, onEditProfile, onLogout, onDeactivate }) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const display_name = user?.name || user?.email || 'Usuario'
  const initials = getInitials(display_name)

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
        <span className='user-menu__avatar' aria-hidden='true'>
          {initials}
        </span>
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          className='user-menu__dropdown'
          role='menu'
          aria-label='Opciones de usuario'
        >
          <div className='user-menu__identity'>
            <span
              className='user-menu__avatar user-menu__avatar--large'
              aria-hidden='true'
            >
              {initials}
            </span>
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
