const AUTH_TOKEN_KEY = 'auth_token'
const AUTH_PROFILE_KEY = 'auth_user_profile'
const AUTH_CHANGE_EVENT = 'auth:changed'

function safeGetItem(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function safeRemoveItem(key) {
  try {
    localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

/*
Notifica a la app (misma pestaña) que cambió el estado de sesión.
El evento `storage` del navegador cubre el resto de las pestañas.
*/
export function notifyAuthChange() {
  if (typeof window === 'undefined') {
    return
  }
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}

export function subscribeAuthChanges(callback) {
  if (typeof window === 'undefined') {
    return () => {}
  }

  function handleStorage(event) {
    if (!event.key || event.key === AUTH_TOKEN_KEY || event.key === AUTH_PROFILE_KEY) {
      callback()
    }
  }

  window.addEventListener('storage', handleStorage)
  window.addEventListener(AUTH_CHANGE_EVENT, callback)

  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener(AUTH_CHANGE_EVENT, callback)
  }
}

export function getAuthToken() {
  return safeGetItem(AUTH_TOKEN_KEY)
}

export function setAuthToken(token) {
  const saved = safeSetItem(AUTH_TOKEN_KEY, token)
  if (saved) {
    notifyAuthChange()
  }
  return saved
}

export function removeAuthToken() {
  const removed = safeRemoveItem(AUTH_TOKEN_KEY)
  safeRemoveItem(AUTH_PROFILE_KEY)
  notifyAuthChange()
  return removed
}

/*
El JWT conserva el nombre con el que se inició sesión. Guardamos aparte el
último perfil conocido para que un cambio de nombre se refleje sin relogin.
*/
export function getStoredUserProfile() {
  const raw = safeGetItem(AUTH_PROFILE_KEY)
  if (!raw) {
    return null
  }

  try {
    const profile = JSON.parse(raw)
    if (!profile?.id) {
      return null
    }
    return {
      id: profile.id,
      name: profile.name || '',
      email: profile.email || ''
    }
  } catch {
    return null
  }
}

export function setStoredUserProfile(profile) {
  if (!profile?.id) {
    return false
  }

  const saved = safeSetItem(
    AUTH_PROFILE_KEY,
    JSON.stringify({
      id: profile.id,
      name: profile.name || '',
      email: profile.email || ''
    })
  )

  if (saved) {
    notifyAuthChange()
  }
  return saved
}

export function clearStoredUserProfile() {
  const removed = safeRemoveItem(AUTH_PROFILE_KEY)
  if (removed) {
    notifyAuthChange()
  }
  return removed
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
  const stored_profile = getStoredUserProfile()
  const has_stored_profile = stored_profile && String(stored_profile.id) === String(payload.id)

  return {
    id: payload.id,
    name: (has_stored_profile && stored_profile.name) || payload.name || '',
    email: (has_stored_profile && stored_profile.email) || payload.email || ''
  }
}

/*
Snapshot estable para useSyncExternalStore: se recalcula solo cuando cambia
el token o el perfil guardado, así no se generan renders infinitos.
*/
let cached_token
let cached_profile_raw
let cached_snapshot = null

export function getAuthSnapshot() {
  const token = getAuthToken()
  const profile_raw = safeGetItem(AUTH_PROFILE_KEY)

  if (cached_snapshot && token === cached_token && profile_raw === cached_profile_raw) {
    return cached_snapshot
  }

  cached_token = token
  cached_profile_raw = profile_raw
  cached_snapshot = {
    token,
    isAuthenticated: isAuthTokenValid(token),
    user: getCurrentUserFromToken(token)
  }

  return cached_snapshot
}

const SERVER_AUTH_SNAPSHOT = {
  token: null,
  isAuthenticated: false,
  user: null
}

export function getServerAuthSnapshot() {
  return SERVER_AUTH_SNAPSHOT
}
