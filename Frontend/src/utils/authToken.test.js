import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearStoredUserProfile,
  decodeAuthToken,
  getAuthSnapshot,
  getAuthToken,
  getCurrentUserFromToken,
  getStoredUserProfile,
  isAuthTokenValid,
  removeAuthToken,
  setAuthToken,
  setStoredUserProfile,
  subscribeAuthChanges
} from './authToken'

function makeToken(payload) {
  const encoded = btoa(JSON.stringify(payload))
  return `header.${encoded}.signature`
}

const valid_token = () =>
  makeToken({
    id: 'user-1',
    name: 'Ana',
    email: 'ana@test.com',
    purpose: 'auth',
    exp: Math.floor(Date.now() / 1000) + 3600
  })

describe('authToken', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('guarda, lee y elimina el token', () => {
    expect(getAuthToken()).toBeNull()
    expect(setAuthToken(valid_token())).toBe(true)
    expect(getAuthToken()).toBeTruthy()
    removeAuthToken()
    expect(getAuthToken()).toBeNull()
  })

  it('decodifica payloads válidos y devuelve null para tokens inválidos', () => {
    const token = valid_token()
    expect(decodeAuthToken(token)).toMatchObject({ id: 'user-1', name: 'Ana' })
    expect(decodeAuthToken('no-es-un-jwt')).toBeNull()
    expect(decodeAuthToken(null)).toBeNull()
  })

  it('valida purpose, expiración y datos mínimos', () => {
    expect(isAuthTokenValid(valid_token())).toBe(true)
    expect(
      isAuthTokenValid(
        makeToken({ id: 'user-1', purpose: 'auth', exp: Math.floor(Date.now() / 1000) - 10 })
      )
    ).toBe(false)
    expect(isAuthTokenValid(makeToken({ id: 'user-1', purpose: 'reset' }))).toBe(false)
    expect(isAuthTokenValid(makeToken({ purpose: 'auth' }))).toBe(false)
  })

  it('prefiere el perfil guardado sobre el del token', () => {
    const token = valid_token()
    setStoredUserProfile({ id: 'user-1', name: 'Ana Actualizada' })
    expect(getStoredUserProfile()).toEqual({
      id: 'user-1',
      name: 'Ana Actualizada',
      email: ''
    })
    expect(getCurrentUserFromToken(token)).toMatchObject({
      id: 'user-1',
      name: 'Ana Actualizada',
      email: 'ana@test.com'
    })
    clearStoredUserProfile()
    expect(getCurrentUserFromToken(token).name).toBe('Ana')
  })

  it('notifica cambios de sesión a los suscriptores', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeAuthChanges(listener)
    setAuthToken(valid_token())
    removeAuthToken()
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
    setAuthToken(valid_token())
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('getAuthSnapshot mantiene la referencia si no cambia la sesión', () => {
    setAuthToken(valid_token())
    const first = getAuthSnapshot()
    expect(first.isAuthenticated).toBe(true)
    expect(first.user.name).toBe('Ana')
    expect(getAuthSnapshot()).toBe(first)
    removeAuthToken()
    expect(getAuthSnapshot().isAuthenticated).toBe(false)
  })
})
