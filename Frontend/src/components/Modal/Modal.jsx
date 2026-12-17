import React, { useEffect, useId, useRef } from 'react'
import { FaXmark } from 'react-icons/fa6'
import './Modal.css'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

function getFocusableElements(container) {
  if (!container) {
    return []
  }
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) => element.getClientRects().length > 0
  )
}

/*
Pila de modales abiertos: si se apila un ConfirmModal sobre otro modal,
solo el superior responde a Escape/Tab y el scroll del body se restaura
cuando se cierra el último.
*/
const modal_stack = []

function Modal({ isOpen, onClose, title, children }) {
  const title_id = useId()
  const card_ref = useRef(null)
  const previous_focus_ref = useRef(null)
  const on_close_ref = useRef(onClose)
  on_close_ref.current = onClose

  /*
  El efecto solo depende de isOpen: el handler de cierre se lee del ref para
  que un re-render del padre no vuelva a robar el foco ni a mover el scroll.
  */
  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    const modal_id = title_id
    const was_empty = modal_stack.length === 0
    modal_stack.push(modal_id)

    previous_focus_ref.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const card = card_ref.current
    const initial_focusables = getFocusableElements(card)
    if (initial_focusables.length > 0) {
      initial_focusables[0].focus()
    } else {
      card?.focus()
    }

    const previous_body_overflow = document.body.style.overflow
    if (was_empty) {
      document.body.style.overflow = 'hidden'
    }

    function is_topmost_modal() {
      return modal_stack[modal_stack.length - 1] === modal_id
    }

    function handleKeyDown(event) {
      if (!is_topmost_modal()) {
        return
      }

      if (event.key === 'Escape') {
        on_close_ref.current?.()
        return
      }

      if (event.key !== 'Tab' || !card) {
        return
      }

      const focusables = getFocusableElements(card)
      if (focusables.length === 0) {
        event.preventDefault()
        card.focus()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement
      const focus_outside = !card.contains(active)

      if (event.shiftKey) {
        if (active === first || focus_outside) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || focus_outside) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)

      const stack_index = modal_stack.lastIndexOf(modal_id)
      if (stack_index !== -1) {
        modal_stack.splice(stack_index, 1)
      }

      if (modal_stack.length === 0) {
        document.body.style.overflow = previous_body_overflow
      }

      const previous_focus = previous_focus_ref.current
      if (previous_focus && document.contains(previous_focus)) {
        previous_focus.focus()
      }
    }
  }, [isOpen, title_id])

  if (!isOpen) {
    return null
  }

  return (
    <div
      className='modal-backdrop'
      role='dialog'
      aria-modal='true'
      aria-labelledby={title_id}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.()
        }
      }}
    >
      <div className='modal-card' ref={card_ref} tabIndex={-1}>
        <div className='modal-header'>
          <h2 id={title_id} className='modal-title'>{title}</h2>
          <button
            type='button'
            className='modal-close-btn'
            onClick={onClose}
            aria-label='Cerrar modal'
          >
            <FaXmark />
          </button>
        </div>
        <div className='modal-body'>
          {children}
        </div>
      </div>
    </div>
  )
}

export default Modal
