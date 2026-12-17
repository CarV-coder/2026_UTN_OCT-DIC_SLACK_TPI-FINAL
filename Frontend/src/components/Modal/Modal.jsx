import React, { useEffect } from 'react'
import { FaXmark } from 'react-icons/fa6'
import './Modal.css'

function Modal({ isOpen, onClose, title, children }) {
  useEffect(() => {
    if (!isOpen) {
      return
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) {
    return null
  }

  return (
    <div
      className='modal-backdrop'
      role='dialog'
      aria-modal='true'
      aria-labelledby='modal-title'
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className='modal-card'>
        <div className='modal-header'>
          <h2 id='modal-title' className='modal-title'>{title}</h2>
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
