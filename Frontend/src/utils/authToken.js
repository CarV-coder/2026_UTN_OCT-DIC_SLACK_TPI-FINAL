const AUTH_TOKEN_KEY = 'auth_token'

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token) {
  localStorage.setItem(AUTH_TOKEN_KEY, token)
}

export function removeAuthToken() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
}

export function decodeAuthToken(token = getAuthToken()) {
  if (!token || typeof token !== 'string') {
    return null
  }

  const parts = token.split('.')
  if (parts.length !== 3) {
    return null
  }

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((char) => `%${(`00${char.charCodeAt(0).toString(16)}`).slice(-2)}`)
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

export function isAuthTokenValid(token = getAuthToken()) {
  const payload = decodeAuthToken(token)
  if (!payload || !payload.id || payload.purpose !== 'auth') {
    return false
  }

  if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
    return false
  }

  return true
}

export function getCurrentUserFromToken(token = getAuthToken()) {
  if (!isAuthTokenValid(token)) {
    return null
  }

  const payload = decodeAuthToken(token)
  return {
    id: payload.id,
    name: payload.name || '',
    email: payload.email || ''
  }
}
