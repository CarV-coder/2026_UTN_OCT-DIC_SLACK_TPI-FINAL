import React from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MessageThread from './MessageThread'

function makeMessage(id, { member_id = 'member-other', content = 'Hola' } = {}) {
  return {
    _id: id,
    contenido: content,
    fecha_creacion: '2026-12-17T12:00:00.000Z',
    fk_id_miembro: {
      _id: member_id,
      rol: 'user',
      fk_id_usuario: { nombre: 'Usuario', email: 'u@test.com' }
    }
  }
}

const base_messages = [makeMessage('m1', { content: 'Primero' })]

function renderThread(props = {}) {
  const handlers = {
    onSendMessage: vi.fn().mockResolvedValue(true),
    onEditMessage: vi.fn().mockResolvedValue(true),
    onDeleteMessage: vi.fn().mockResolvedValue(true),
    ...props
  }
  const utils = render(
    <MessageThread
      messages={base_messages}
      currentMemberId='member-me'
      conversationKey='channel-1'
      {...handlers}
    />
  )
  return { ...utils, handlers }
}

function getList(container) {
  return container.querySelector('.message-thread__list')
}

function setScrollMetrics(list, { scrollHeight, clientHeight, scrollTop }) {
  Object.defineProperty(list, 'scrollHeight', {
    configurable: true,
    value: scrollHeight
  })
  Object.defineProperty(list, 'clientHeight', {
    configurable: true,
    value: clientHeight
  })
  list.scrollTop = scrollTop
}

describe('MessageThread scroll inteligente', () => {
  let scroll_spy

  beforeEach(() => {
    scroll_spy = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {})
  })

  it('baja automaticamente al cargar la conversacion', () => {
    renderThread()
    expect(scroll_spy).toHaveBeenCalledTimes(1)
    expect(scroll_spy).toHaveBeenCalledWith({ behavior: 'auto' })
  })

  it('hace scroll suave si el usuario esta cerca del final', () => {
    const { container, rerender, handlers } = renderThread()
    const list = getList(container)
    setScrollMetrics(list, { scrollHeight: 1000, clientHeight: 400, scrollTop: 560 })
    fireEvent.scroll(list)
    scroll_spy.mockClear()

    rerender(
      <MessageThread
        messages={[...base_messages, makeMessage('m2', { content: 'Nuevo' })]}
        currentMemberId='member-me'
        conversationKey='channel-1'
        {...handlers}
      />
    )

    expect(scroll_spy).toHaveBeenCalledWith({ behavior: 'smooth' })
    expect(screen.queryByRole('button', { name: /Nuevos mensajes/i })).not.toBeInTheDocument()
  })

  it('muestra el boton de nuevos mensajes si el usuario esta lejos del final', async () => {
    const user = userEvent.setup()
    const { container, rerender, handlers } = renderThread()
    const list = getList(container)
    setScrollMetrics(list, { scrollHeight: 2000, clientHeight: 400, scrollTop: 0 })
    fireEvent.scroll(list)
    scroll_spy.mockClear()

    rerender(
      <MessageThread
        messages={[...base_messages, makeMessage('m2', { content: 'Nuevo' })]}
        currentMemberId='member-me'
        conversationKey='channel-1'
        {...handlers}
      />
    )

    expect(scroll_spy).not.toHaveBeenCalled()
    const jump_button = screen.getByRole('button', { name: /Nuevos mensajes/i })
    expect(jump_button).toBeInTheDocument()

    await user.click(jump_button)
    expect(scroll_spy).toHaveBeenCalledWith({ behavior: 'smooth' })
    expect(screen.queryByRole('button', { name: /Nuevos mensajes/i })).not.toBeInTheDocument()
  })

  it('auto-scrollea si el mensaje nuevo es propio aunque este lejos del final', () => {
    const { container, rerender, handlers } = renderThread()
    const list = getList(container)
    setScrollMetrics(list, { scrollHeight: 2000, clientHeight: 400, scrollTop: 0 })
    fireEvent.scroll(list)
    scroll_spy.mockClear()

    rerender(
      <MessageThread
        messages={[
          ...base_messages,
          makeMessage('m2', { member_id: 'member-me', content: 'Mio' })
        ]}
        currentMemberId='member-me'
        conversationKey='channel-1'
        {...handlers}
      />
    )

    expect(scroll_spy).toHaveBeenCalledWith({ behavior: 'smooth' })
    expect(screen.queryByRole('button', { name: /Nuevos mensajes/i })).not.toBeInTheDocument()
  })

  it('resetea el scroll al cambiar de conversacion', () => {
    const { container, rerender, handlers } = renderThread()
    const list = getList(container)
    setScrollMetrics(list, { scrollHeight: 2000, clientHeight: 400, scrollTop: 0 })
    fireEvent.scroll(list)

    rerender(
      <MessageThread
        messages={[...base_messages, makeMessage('m2', { content: 'Nuevo' })]}
        currentMemberId='member-me'
        conversationKey='channel-1'
        {...handlers}
      />
    )
    expect(screen.getByRole('button', { name: /Nuevos mensajes/i })).toBeInTheDocument()

    scroll_spy.mockClear()
    rerender(
      <MessageThread
        messages={[makeMessage('o1', { content: 'Otro canal' })]}
        currentMemberId='member-me'
        conversationKey='channel-2'
        {...handlers}
      />
    )

    expect(scroll_spy).toHaveBeenCalledWith({ behavior: 'auto' })
    expect(screen.queryByRole('button', { name: /Nuevos mensajes/i })).not.toBeInTheDocument()
  })
})

describe('MessageThread confirmacion de eliminacion', () => {
  it('pide confirmacion antes de eliminar un mensaje', async () => {
    const user = userEvent.setup()
    const { handlers } = renderThread({ canModerate: true })

    const delete_button = screen.getByRole('button', { name: /Eliminar mensaje/i })
    await user.click(delete_button)

    expect(handlers.onDeleteMessage).not.toHaveBeenCalled()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(
      within(dialog).getByText(/¿Seguro que querés eliminar este mensaje\?/i)
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Eliminar mensaje' }))
    expect(handlers.onDeleteMessage).toHaveBeenCalledWith('m1')
  })
})
