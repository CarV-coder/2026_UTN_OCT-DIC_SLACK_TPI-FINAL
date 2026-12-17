import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ConfirmModal from './ConfirmModal'

describe('ConfirmModal', () => {
  it('muestra título, mensaje y acciones', () => {
    render(
      <ConfirmModal
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title='Eliminar mensaje'
        confirmLabel='Eliminar mensaje'
      >
        <p>¿Seguro que querés eliminarlo?</p>
      </ConfirmModal>
    )

    expect(screen.getByRole('dialog', { name: 'Eliminar mensaje' })).toBeInTheDocument()
    expect(screen.getByText('¿Seguro que querés eliminarlo?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Eliminar mensaje' })).toBeInTheDocument()
  })

  it('no renderiza nada cuando está cerrado', () => {
    render(
      <ConfirmModal isOpen={false} title='Confirmar' onConfirm={vi.fn()}>
        <p>Mensaje</p>
      </ConfirmModal>
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('llama a onConfirm y a onClose desde sus botones', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onClose = vi.fn()

    render(
      <ConfirmModal isOpen onClose={onClose} onConfirm={onConfirm} title='Confirmar'>
        <p>Mensaje</p>
      </ConfirmModal>
    )

    await user.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('muestra el error y bloquea acciones mientras carga', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onConfirm = vi.fn()

    render(
      <ConfirmModal
        isOpen
        onClose={onClose}
        onConfirm={onConfirm}
        title='Eliminar canal'
        loading
        loadingLabel='Eliminando…'
        confirmLabel='Eliminar canal'
        error='No se pudo eliminar'
      >
        <p>Mensaje</p>
      </ConfirmModal>
    )

    const confirm_button = screen.getByRole('button', { name: 'Eliminando…' })
    expect(confirm_button).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled()
    expect(screen.queryByText('No se pudo eliminar')).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(onClose).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('muestra el error cuando la carga terminó', () => {
    render(
      <ConfirmModal
        isOpen
        title='Eliminar canal'
        error='No se pudo eliminar'
        onConfirm={vi.fn()}
      >
        <p>Mensaje</p>
      </ConfirmModal>
    )
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo eliminar')
  })

  it('apilado sobre otro modal, solo el superior responde a Escape', async () => {
    const user = userEvent.setup()
    const on_parent_close = vi.fn()
    const on_confirm_close = vi.fn()

    render(
      <>
        <ConfirmModal isOpen onClose={on_parent_close} onConfirm={vi.fn()} title='Padre'>
          <p>Padre</p>
        </ConfirmModal>
        <ConfirmModal isOpen onClose={on_confirm_close} onConfirm={vi.fn()} title='Hijo'>
          <p>Hijo</p>
        </ConfirmModal>
      </>
    )

    await user.keyboard('{Escape}')
    expect(on_confirm_close).toHaveBeenCalledTimes(1)
    expect(on_parent_close).not.toHaveBeenCalled()
  })
})
