import React from 'react'
import { FaEllipsis, FaPen, FaTrash } from 'react-icons/fa6'

/*
Menú de acciones del canal (editar / eliminar).
El estado de apertura y manejo de teclado vienen del useMenu del padre para
coordinar el cierre con el buscador.
*/
function ConversationHeaderMenu({
  isOpen,
  menuId,
  triggerRef,
  menuRef,
  onToggle,
  onTriggerKeyDown,
  onMenuKeyDown,
  onEdit,
  onDelete
}) {
  if (!onEdit && !onDelete) {
    return null
  }

  return (
    <div className='conv-header__menu'>
      <button
        ref={triggerRef}
        type='button'
        className={`conv-header__btn${isOpen ? ' conv-header__btn--active' : ''}`}
        onClick={onToggle}
        onKeyDown={onTriggerKeyDown}
        title='Más opciones'
        aria-label='Más opciones'
        aria-haspopup='menu'
        aria-expanded={isOpen}
        aria-controls={menuId}
      >
        <FaEllipsis aria-hidden='true' />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          id={menuId}
          className='conv-header__dropdown'
          role='menu'
          aria-label='Acciones del canal'
          onKeyDown={onMenuKeyDown}
        >
          {onEdit && (
            <button
              type='button'
              className='conv-header__dropdown-item'
              role='menuitem'
              onClick={onEdit}
            >
              <FaPen aria-hidden='true' />
              Editar canal
            </button>
          )}
          {onDelete && (
            <button
              type='button'
              className='conv-header__dropdown-item conv-header__dropdown-item--danger'
              role='menuitem'
              onClick={onDelete}
            >
              <FaTrash aria-hidden='true' />
              Eliminar canal
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default ConversationHeaderMenu
