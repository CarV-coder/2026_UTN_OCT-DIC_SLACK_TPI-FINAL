import { apiRequest } from './apiClient'

/*
Datos del usuario autenticado.
El Home los consulta para mostrar siempre el nombre guardado en el backend,
aunque el JWT conserve el nombre con el que se inició sesión.
*/
export async function getUserProfile(user_id, signal) {
  return apiRequest(`/api/users/${encodeURIComponent(user_id)}`, {
    method: 'GET',
    signal
  })
}

export async function updateUserProfile(user_id, nombre, signal) {
  return apiRequest(`/api/users/${encodeURIComponent(user_id)}`, {
    method: 'PUT',
    signal,
    body: {
      nombre: nombre.trim()
    }
  })
}

export async function deactivateUserAccount(user_id, signal) {
  return apiRequest(`/api/users/${encodeURIComponent(user_id)}`, {
    method: 'DELETE',
    signal
  })
}
