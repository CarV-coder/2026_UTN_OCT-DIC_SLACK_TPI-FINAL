import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import useRequest from './useRequest'

describe('useRequest', () => {
  it('maneja loading, response y error en una petición exitosa', async () => {
    const { result } = renderHook(() => useRequest())
    let value

    expect(result.current.loading).toBe(false)

    await act(async () => {
      value = await result.current.sendRequest(async () => ({ ok: true }))
    })

    expect(value).toEqual({ ok: true })
    expect(result.current.response).toEqual({ ok: true })
    expect(result.current.error).toBeNull()
    expect(result.current.loading).toBe(false)
  })

  it('captura errores y devuelve null', async () => {
    const { result } = renderHook(() => useRequest())

    await act(async () => {
      const value = await result.current.sendRequest(async () => {
        throw new Error('Falla de red')
      })
      expect(value).toBeNull()
    })

    expect(result.current.error).toBe('Falla de red')
    expect(result.current.response).toBeNull()
    expect(result.current.loading).toBe(false)
  })

  it('ignora AbortError sin setear error', async () => {
    const { result } = renderHook(() => useRequest())

    await act(async () => {
      await result.current.sendRequest(async () => {
        const error = new Error('abortado')
        error.name = 'AbortError'
        throw error
      })
    })

    expect(result.current.error).toBeNull()
    expect(result.current.loading).toBe(false)
  })

  it('descarta respuestas de peticiones superpuestas', async () => {
    const { result } = renderHook(() => useRequest())
    let resolve_first
    let resolve_second
    let first_promise
    let second_promise

    act(() => {
      first_promise = result.current.sendRequest(
        () =>
          new Promise((resolve) => {
            resolve_first = resolve
          })
      )
    })

    act(() => {
      second_promise = result.current.sendRequest(
        () =>
          new Promise((resolve) => {
            resolve_second = resolve
          })
      )
    })

    await act(async () => {
      resolve_second('segunda')
      await expect(second_promise).resolves.toBe('segunda')
      resolve_first('primera')
      await first_promise
    })

    expect(result.current.response).toBe('segunda')
    expect(result.current.loading).toBe(false)
  })

  it('reset limpia el estado y aborta la petición en curso', async () => {
    const { result } = renderHook(() => useRequest())
    const aborted = vi.fn()
    let request_promise
    const send_request = result.current.sendRequest

    act(() => {
      request_promise = send_request(
        (signal) =>
          new Promise((resolve) => {
            signal.addEventListener('abort', () => {
              aborted()
              resolve('tarde')
            })
          })
      )
    })

    expect(result.current.loading).toBe(true)
    act(() => {
      result.current.reset()
    })

    await act(async () => {
      await request_promise
    })
    expect(aborted).toHaveBeenCalledTimes(1)
    expect(result.current.loading).toBe(false)
    expect(result.current.response).toBeNull()
    expect(result.current.error).toBeNull()
  })
})
