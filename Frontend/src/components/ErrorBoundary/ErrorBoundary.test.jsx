import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ErrorBoundary from './ErrorBoundary'

function Bomb({ should_throw }) {
  if (should_throw) {
    throw new Error('boom')
  }
  return <p>Contenido recuperado</p>
}

describe('ErrorBoundary', () => {
  let console_error_spy

  beforeEach(() => {
    console_error_spy = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    console_error_spy.mockRestore()
  })

  it('muestra el contenido cuando no hay errores', () => {
    render(
      <ErrorBoundary>
        <p>Todo bien</p>
      </ErrorBoundary>
    )
    expect(screen.getByText('Todo bien')).toBeInTheDocument()
  })

  it('captura el error y muestra el fallback con título y mensaje', () => {
    render(
      <ErrorBoundary title='Error de prueba' message='Algo falló'>
        <Bomb should_throw />
      </ErrorBoundary>
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('Error de prueba')).toBeInTheDocument()
    expect(screen.getByText('Algo falló')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/home')
  })

  it('reintenta y vuelve a montar los hijos', async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const { rerender } = render(
      <ErrorBoundary onRetry={onRetry}>
        <Bomb should_throw />
      </ErrorBoundary>
    )

    rerender(
      <ErrorBoundary onRetry={onRetry}>
        <Bomb should_throw={false} />
      </ErrorBoundary>
    )

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Contenido recuperado')).toBeInTheDocument()
  })

  it('se resetea cuando cambia resetKey', () => {
    const { rerender } = render(
      <ErrorBoundary resetKey='workspace-1'>
        <Bomb should_throw />
      </ErrorBoundary>
    )
    expect(screen.getByRole('alert')).toBeInTheDocument()

    rerender(
      <ErrorBoundary resetKey='workspace-2'>
        <Bomb should_throw={false} />
      </ErrorBoundary>
    )
    expect(screen.getByText('Contenido recuperado')).toBeInTheDocument()
  })
})
