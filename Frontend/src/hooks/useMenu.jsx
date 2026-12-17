import { useCallback, useEffect, useId, useRef, useState } from 'react'

const MENU_ITEM_SELECTOR = '[role="menuitem"]:not([disabled]):not([aria-disabled="true"])'

/*
Hook para menús desplegables accesibles (patrón menu button):
- Al abrir, mueve el foco al primer item.
- ArrowDown / ArrowUp / Home / End recorren los items.
- Escape cierra y devuelve el foco al botón que abrió el menú.
- Tab o un click afuera cierran el menú.
*/
export default function useMenu({ onClose } = {}) {
  const [isOpen, setIsOpen] = useState(false)
  const menuId = useId()
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const getItems = useCallback(() => {
    const menu = menuRef.current
    if (!menu) {
      return []
    }
    return Array.from(menu.querySelectorAll(MENU_ITEM_SELECTOR))
  }, [])

  const close = useCallback(({ restoreFocus = false } = {}) => {
    setIsOpen(false)
    onCloseRef.current?.()
    if (restoreFocus) {
      triggerRef.current?.focus()
    }
  }, [])

  const open = useCallback(() => {
    setIsOpen(true)
  }, [])

  const toggle = useCallback(() => {
    if (isOpen) {
      close()
    } else {
      open()
    }
  }, [isOpen, close, open])

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    const first_item = getItems()[0]
    first_item?.focus()

    function handlePointerDown(event) {
      const target = event.target
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return
      }
      close()
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        close({ restoreFocus: true })
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, close, getItems])

  function handleTriggerKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      open()
    }
  }

  function handleMenuKeyDown(event) {
    if (event.key === 'Tab') {
      close()
      return
    }

    const items = getItems()
    if (items.length === 0) {
      return
    }

    let next_index = null
    const current_index = items.indexOf(document.activeElement)

    if (event.key === 'ArrowDown') {
      next_index = (current_index + 1) % items.length
    } else if (event.key === 'ArrowUp') {
      next_index = (current_index - 1 + items.length) % items.length
    } else if (event.key === 'Home') {
      next_index = 0
    } else if (event.key === 'End') {
      next_index = items.length - 1
    }

    if (next_index !== null) {
      event.preventDefault()
      items[next_index].focus()
    }
  }

  return {
    isOpen,
    menuId,
    triggerRef,
    menuRef,
    open,
    close,
    toggle,
    handleTriggerKeyDown,
    handleMenuKeyDown
  }
}
