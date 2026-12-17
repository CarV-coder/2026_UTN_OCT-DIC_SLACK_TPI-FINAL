import React from 'react'
import Alert from '../Alert/Alert'
import Modal from '../Modal/Modal'
import './ConfirmModal.css'

/*
Diálogo de confirmación para acciones destructivas.
Envuelve a Modal y estandariza mensaje + error + acciones (Cancelar / Confirmar).
Mientras `loading` es true no se puede cerrar ni cancelar.
*/
function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  loading = false,
  loadingLabel = 'Procesando…',
  error = null
}) {
  function handleClose() {
    if (!loading) {
      onClose?.()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title}>
      <div className='form-stack confirm-modal'>
        <div className='confirm-modal__message'>{children}</div>
        {error && !loading && <Alert type='error'>{error}</Alert>}
        <div className='modal-actions'>
          <button
            type='button'
            className='modal-btn-secondary'
            onClick={handleClose}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type='button'
            className='modal-btn-danger'
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && (
              <span
                className='spinner spinner--sm spinner--on-brand'
                aria-hidden='true'
              ></span>
            )}
            {loading ? loadingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default ConfirmModal
