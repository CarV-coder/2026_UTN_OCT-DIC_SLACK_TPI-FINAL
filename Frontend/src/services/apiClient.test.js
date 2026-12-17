import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.stubEnv('VITE_APP_URL_BACKEND', 'http://api.test')

const { apiRequest, ApiError } = await import('./apiClient')
const { getAuthToken, setAuthToken, removeAuthToken } = await import('../utils/authToken')

function makeValidToken() {
  const payload = btoa(
    JSON.stringify({
      id: 'user-1',
      purpose: 'auth',
      exp: Math.floor(Date.now() / 1000) + 3600
    })
  )
  return `header.${payload}.signature`
}

function jsonResponse(body, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    text: async () => (body === undefined ? '' : JSON.stringify(body))
  }
}

describe('apiRequest', () => {
  let fetch_mock

  beforeEach(() => {
    fetch_mock = vi.fn()
    vi.stubGlobal('fetch', fetch_mock)
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('serializa bodies JSON, agrega Content-Type y Authorization', async () => {
    setAuthToken(makeValidToken())
    fetch_mock.mockResolvedValue(jsonResponse({ ok: true, data: { id: 'c1' } }))

    const result = await apiRequest('/api/channels', {
      method: 'POST',
      body: { name: 'general' }
    })

    expect(result).toEqual({ ok: true, data: { id: 'c1' } })
    expect(fetch_mock).toHaveBeenCalledTimes(1)
    const [url, options] = fetch_mock.mock.calls[0]
    expect(url).toBe('http://api.test/api/channels')
    expect(options.method).toBe('POST')
    expect(options.body).toBe(JSON.stringify({ name: 'general' }))
    expect(options.headers['Content-Type']).toBe('application/json')
    expect(options.headers.Authorization).toBe(`Bearer ${getAuthToken()}`)
  })

  it('envía FormData tal cual y no fija Content-Type', async () => {
    fetch_mock.mockResolvedValue(jsonResponse({ ok: true, data: { files: [] } }))

    const form_data = new FormData()
    form_data.append('file', new Blob(['hola'], { type: 'text/plain' }), 'hola.txt')

    const result = await apiRequest('/api/files/upload', {
      method: 'POST',
      body: form_data,
      auth: false
    })

    expect(result).toEqual({ ok: true, data: { files: [] } })
    const [, options] = fetch_mock.mock.calls[0]
    expect(options.body).toBe(form_data)
    expect(options.headers['Content-Type']).toBeUndefined()
    expect(options.headers.Authorization).toBeUndefined()
  })

  it('devuelve null para respuestas vacías', async () => {
    fetch_mock.mockResolvedValue(jsonResponse(undefined, { status: 204 }))
    const result = await apiRequest('/api/ping', { auth: false })
    expect(result).toBeNull()
  })

  it('lanza ApiError con status y mensaje del servidor ante errores HTTP', async () => {
    fetch_mock.mockResolvedValue(
      jsonResponse({ ok: false, message: 'Nombre inválido' }, { ok: false, status: 400 })
    )

    await expect(apiRequest('/api/channels', { auth: false })).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Nombre inválido'
    })
  })

  it('ante un 401 autenticado limpia el token y emite auth:unauthorized', async () => {
    setAuthToken(makeValidToken())
    fetch_mock.mockResolvedValue(
      jsonResponse({ message: 'Token inválido' }, { ok: false, status: 401 })
    )
    const listener = vi.fn()
    window.addEventListener('auth:unauthorized', listener)

    await expect(apiRequest('/api/private')).rejects.toBeInstanceOf(ApiError)

    expect(getAuthToken()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener.mock.calls[0][0].detail.message).toBe('Token inválido')
    window.removeEventListener('auth:unauthorized', listener)
  })

  it('aborta por timeout y lanza ApiError 408', async () => {
    vi.useFakeTimers()
    fetch_mock.mockImplementation((url, options) =>
      new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    )

    const request_promise = apiRequest('/api/lento', { auth: false, timeoutMs: 50 })
    const assertion = expect(request_promise).rejects.toMatchObject({ status: 408 })
    await vi.advanceTimersByTimeAsync(60)
    await assertion
  })

  it('respeta un AbortSignal externo sin convertirlo en ApiError', async () => {
    fetch_mock.mockImplementation((url, options) =>
      new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
    )
    const controller = new AbortController()

    const request_promise = apiRequest('/api/cancelable', {
      auth: false,
      signal: controller.signal
    })
    const assertion = expect(request_promise).rejects.toMatchObject({ name: 'AbortError' })
    controller.abort()
    await assertion
  })

  it('omite el token si expiró y emite auth:unauthorized', async () => {
    const expired_payload = btoa(
      JSON.stringify({
        id: 'user-1',
        purpose: 'auth',
        exp: Math.floor(Date.now() / 1000) - 60
      })
    )
    setAuthToken(`header.${expired_payload}.signature`)
    const listener = vi.fn()
    window.addEventListener('auth:unauthorized', listener)

    await expect(apiRequest('/api/private')).rejects.toMatchObject({ status: 401 })
    expect(fetch_mock).not.toHaveBeenCalled()
    expect(listener).toHaveBeenCalledTimes(1)

    removeAuthToken()
    window.removeEventListener('auth:unauthorized', listener)
  })
})
