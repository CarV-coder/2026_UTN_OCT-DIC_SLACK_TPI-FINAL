import { getAuthToken, isAuthTokenValid, removeAuthToken } from '../utils/authToken'

const RAW_API_URL = import.meta.env.VITE_APP_URL_BACKEND || ''
const API_URL = RAW_API_URL.trim().replace(/\/+$/, '')
const DEFAULT_TIMEOUT_MS = 15000

export class ApiError extends Error {
  constructor(message, status = 0, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

function notifyUnauthorized(message) {
  removeAuthToken()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('auth:unauthorized', {
        detail: { message }
      })
    )
  }
}

async function parseResponseBody(response) {
  const text = await response.text()
  if (!text) {
    return null
  }

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * Cliente HTTP centralizado para todas las consultas a la API.
 * Maneja timeout, AbortSignal, parsing seguro de JSON, errores HTTP
 * y expiración de sesión (401).
 */
export async function apiRequest(
  endpoint,
  {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    signal,
    timeoutMs = DEFAULT_TIMEOUT_MS
  } = {}
) {
  if (!API_URL) {
    throw new ApiError('Falta configurar VITE_APP_URL_BACKEND en el frontend', 0)
  }

  const requestHeaders = { ...headers }

  if (auth) {
    const authToken = getAuthToken()
    if (!authToken || !isAuthTokenValid(authToken)) {
      const sessionMessage = 'Tu sesión expiró, iniciá sesión nuevamente'
      notifyUnauthorized(sessionMessage)
      throw new ApiError(sessionMessage, 401)
    }
    requestHeaders.Authorization = `Bearer ${authToken}`
  }

  let serializedBody
  if (body !== undefined) {
    if (typeof FormData !== 'undefined' && body instanceof FormData) {
      // El navegador debe setear el Content-Type con el boundary multipart.
      serializedBody = body
    } else {
      requestHeaders['Content-Type'] = 'application/json'
      serializedBody = JSON.stringify(body)
    }
  }

  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const handleExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId)
      throw new DOMException('Aborted', 'AbortError')
    }
    signal.addEventListener('abort', handleExternalAbort, { once: true })
  }

  try {
    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
    const response = await fetch(`${API_URL}${normalizedEndpoint}`, {
      method,
      headers: requestHeaders,
      body: serializedBody,
      signal: controller.signal
    })

    const responseBody = await parseResponseBody(response)

    if (!response.ok || (responseBody && responseBody.ok === false)) {
      const errorMessage =
        responseBody?.message ||
        `Error del servidor (${response.status || 'desconocido'})`

      if (auth && response.status === 401) {
        notifyUnauthorized(errorMessage)
      }

      throw new ApiError(errorMessage, response.status, responseBody)
    }

    return responseBody
  } catch (error) {
    if (error.name === 'AbortError') {
      if (timedOut) {
        throw new ApiError('La solicitud tardó demasiado tiempo. Intentá nuevamente.', 408)
      }
      throw error
    }

    if (error instanceof ApiError) {
      throw error
    }

    throw new ApiError(
      'No se pudo conectar con el servidor. Verificá tu conexión.',
      0
    )
  } finally {
    clearTimeout(timeoutId)
    if (signal) {
      signal.removeEventListener('abort', handleExternalAbort)
    }
  }
}
