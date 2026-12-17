import React, { useCallback, useState } from 'react'
import {
  FaArrowsRotate,
  FaBars,
  FaBell,
  FaThumbtack,
  FaUsers
} from 'react-icons/fa6'
import useRefreshSpin from '../../hooks/useRefreshSpin'
import useMenu from '../../hooks/useMenu'
import ConversationHeaderMenu from './ConversationHeaderMenu'
import ConversationSearch from './ConversationSearch'
import './ConversationHeader.css'

/*
Cabecera compartida por canales y mensajes directos.
Compone la identidad del canal, el buscador (ConversationSearch), las acciones
y el menú de opciones (ConversationHeaderMenu).
*/

function ConversationHeader({
  icon,
  title,
  topic,
  onRefresh,
  canManage = false,
  onEdit,
  onDelete,
  onToggleMembers,
  onOpenSidebar,
  membersOpen = false,
  memberCount = 0
}) {
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const {
    isOpen: isMenuOpen,
    menuId,
    triggerRef: menuTriggerRef,
    menuRef,
    close: closeMenu,
    toggle: toggleMenu,
    handleTriggerKeyDown: handleMenuTriggerKeyDown,
    handleMenuKeyDown
  } = useMenu()
  const { isSpinning: isRefreshing, run: runRefresh } = useRefreshSpin()

  const openSearch = useCallback(() => setIsSearchOpen(true), [])
  const closeSearch = useCallback(() => setIsSearchOpen(false), [])

  function handleRefresh() {
    if (onRefresh) {
      runRefresh(onRefresh)
    }
  }

  function handleToggleMenu() {
    toggleMenu()
    setIsSearchOpen(false)
  }

  function handleEdit() {
    closeMenu()
    onEdit?.()
  }

  function handleDelete() {
    closeMenu()
    onDelete?.()
  }

  return (
    <header className='conv-header'>
      {onOpenSidebar && (
        <button
          type='button'
          className='conv-header__hamburger'
          onClick={onOpenSidebar}
          title='Abrir menú del workspace'
          aria-label='Abrir menú del workspace'
        >
          <FaBars aria-hidden='true' />
        </button>
      )}

      <div className='conv-header__identity'>
        <span className='conv-header__icon' aria-hidden='true'>
          {icon}
        </span>
        <h1 className='conv-header__title' title={title}>
          {title}
        </h1>
        {topic && (
          <>
            <span className='conv-header__divider' aria-hidden='true'></span>
            <p className='conv-header__topic' title={topic}>
              {topic}
            </p>
          </>
        )}
      </div>

      <div className='conv-header__actions'>
        <ConversationSearch
          isOpen={isSearchOpen}
          onOpen={openSearch}
          onClose={closeSearch}
          onSelectResult={closeMenu}
        />

        <button
          type='button'
          className='conv-header__btn'
          disabled
          title='Notificaciones (próximamente)'
          aria-label='Notificaciones (próximamente)'
        >
          <FaBell aria-hidden='true' />
        </button>
        <button
          type='button'
          className='conv-header__btn'
          disabled
          title='Mensajes fijados (próximamente)'
          aria-label='Mensajes fijados (próximamente)'
        >
          <FaThumbtack aria-hidden='true' />
        </button>

        <button
          type='button'
          className={`conv-header__btn${membersOpen ? ' conv-header__btn--active' : ''}`}
          onClick={onToggleMembers}
          title='Mostrar u ocultar la lista de miembros'
          aria-label='Mostrar u ocultar la lista de miembros'
          aria-pressed={membersOpen}
        >
          <FaUsers aria-hidden='true' />
          <span className='conv-header__count'>{memberCount}</span>
        </button>

        <button
          type='button'
          className='conv-header__btn'
          onClick={handleRefresh}
          title={isRefreshing ? 'Actualizando mensajes…' : 'Actualizar mensajes'}
          aria-label='Actualizar mensajes'
          aria-busy={isRefreshing}
        >
          <FaArrowsRotate
            aria-hidden='true'
            className={
              isRefreshing
                ? 'refresh-icon refresh-icon--spinning'
                : 'refresh-icon'
            }
          />
        </button>

        {canManage && (onEdit || onDelete) && (
          <ConversationHeaderMenu
            isOpen={isMenuOpen}
            menuId={menuId}
            triggerRef={menuTriggerRef}
            menuRef={menuRef}
            onToggle={handleToggleMenu}
            onTriggerKeyDown={handleMenuTriggerKeyDown}
            onMenuKeyDown={handleMenuKeyDown}
            onEdit={onEdit ? handleEdit : undefined}
            onDelete={onDelete ? handleDelete : undefined}
          />
        )}
      </div>
    </header>
  )
}

export default ConversationHeader
