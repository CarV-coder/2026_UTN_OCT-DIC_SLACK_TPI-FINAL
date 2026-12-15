import { apiRequest } from './apiClient'

/*
Interaccion con la API de autenticación
*/

export async function login(email, password, signal) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    auth: false,
    signal,
    body: {
      email: email.trim(),
      password
    }
  })
}

export async function register(username, email, password, signal) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    auth: false,
    signal,
    body: {
      username: username.trim(),
      email: email.trim(),
      password
    }
  })
}

/*
Reenvio de verificacion: le pasamos el email al backend para que le re-cree
el token y le envie devuelta el mail con el link de verificacion.
Ruta backend: POST /api/auth/verify-email/resend
*/
export async function resendEmailVerification(email, signal) {
  return apiRequest('/api/auth/verify-email/resend', {
    method: 'POST',
    auth: false,
    signal,
    body: {
      email: email.trim()
    }
  })
}

/*
Verificamos el email enviando el token que llego por querystring desde el link del correo
*/
export async function verifyEmail(verification_token, signal) {
  return apiRequest(
    `/api/auth/verify-email?verification_token=${encodeURIComponent(verification_token)}`,
    {
      method: 'GET',
      auth: false,
      signal
    }
  )
}

/*
Solicitud de restablecimiento de contrasena: le pasamos el email al backend para que
(cuando el usuario exista) le envie un mail con un link para crear una contrasena nueva
*/
export async function forgotPassword(email, signal) {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    auth: false,
    signal,
    body: {
      email: email.trim()
    }
  })
}

/*
Restablecimiento de contrasena: enviamos el reset_token que llego por querystring
desde el link del mail junto con la nueva password
*/
export async function resetPassword(reset_token, password, signal) {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    auth: false,
    signal,
    body: {
      reset_token,
      password
    }
  })
}

/*
Solicitud de reactivacion de una cuenta desactivada: el backend envia un
mail con un link firmado solo si el correo pertenece a una cuenta inactiva.
*/
export async function requestAccountReactivation(email, signal) {
  return apiRequest('/api/auth/reactivate/request', {
    method: 'POST',
    auth: false,
    signal,
    body: {
      email: email.trim()
    }
  })
}
