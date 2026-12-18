import express from "express"
import {
    confirmReactivationPage,
    forgotPassword,
    login,
    reactivateAccount,
    register,
    requestReactivation,
    resendVerificationEmail,
    resetPassword,
    verifyEmail
} from "../controllers/auth.controller.js"

const auth_router = express.Router()

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registrar un nuevo usuario
 *     description: >
 *       Crea un usuario con nombre de usuario, email y contraseña, y envía un correo de verificación.
 *       El usuario queda creado pero sin email verificado.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password]
 *             properties:
 *               username:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 50
 *                 example: ana_perez
 *               email:
 *                 type: string
 *                 format: email
 *                 maxLength: 50
 *                 example: ana@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: Mínimo 8 caracteres y máximo 72 bytes (límite de bcrypt).
 *                 example: Contraseña123
 *           example:
 *             username: ana_perez
 *             email: ana@example.com
 *             password: Contraseña123
 *     responses:
 *       '201':
 *         description: Usuario registrado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example: { ok: true, status: 201, message: "Usuario registrado exitosamente" }
 *       '400':
 *         description: Datos inválidos, email duplicado o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               required:
 *                 value: { ok: false, status: 400, message: "El correo, la contraseña y el nombre de usuario son requeridos" }
 *               blank_username:
 *                 value: { ok: false, status: 400, message: "El nombre de usuario es requerido" }
 *               username_short:
 *                 value: { ok: false, status: 400, message: "El nombre de usuario debe tener al menos 2 caracteres" }
 *               username_long:
 *                 value: { ok: false, status: 400, message: "El nombre de usuario no puede superar los 50 caracteres" }
 *               invalid_email:
 *                 value: { ok: false, status: 400, message: "El correo electrónico no es válido" }
 *               email_long:
 *                 value: { ok: false, status: 400, message: "El correo electrónico no puede superar los 50 caracteres" }
 *               password_short:
 *                 value: { ok: false, status: 400, message: "La contraseña debe tener al menos 8 caracteres" }
 *               password_long:
 *                 value: { ok: false, status: 400, message: "La contraseña no puede superar los 72 bytes" }
 *               email_duplicated:
 *                 value: { ok: false, status: 400, message: "El correo electrónico ya está registrado" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '409':
 *         $ref: '#/components/responses/Conflict'
 *       '500':
 *         description: No se pudo enviar el correo de verificación o error inesperado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               email_error:
 *                 value: { ok: false, status: 500, message: "No se pudo enviar el correo de verificación, intenta nuevamente" }
 *               internal:
 *                 value: { ok: false, status: 500, message: "Error interno del servidor" }
 */
auth_router.post(
    "/register",
    register
)

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Iniciar sesión
 *     description: >
 *       Autentica con email y contraseña. Devuelve un JWT válido por 1 día.
 *       Requiere email verificado y cuenta activa.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ana@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Contraseña123
 *           example:
 *             email: ana@example.com
 *             password: Contraseña123
 *     responses:
 *       '200':
 *         description: Inicio de sesión exitoso
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   required: [data]
 *                   properties:
 *                     data:
 *                       type: object
 *                       required: [auth_token]
 *                       properties:
 *                         auth_token:
 *                           type: string
 *                           example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Inicio de sesión exitoso"
 *               data: { auth_token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." }
 *       '400':
 *         description: Datos faltantes, email inválido o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               required:
 *                 value: { ok: false, status: 400, message: "El correo y la contraseña son requeridos" }
 *               invalid_email:
 *                 value: { ok: false, status: 400, message: "El correo electrónico no es válido" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '401':
 *         description: Correo o contraseña incorrectos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 401, message: "Correo o contraseña incorrectos" }
 *       '403':
 *         description: Email sin verificar o cuenta desactivada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               not_verified:
 *                 value: { ok: false, status: 403, message: "Tenés que verificar tu correo electrónico antes de iniciar sesión" }
 *               inactive:
 *                 value: { ok: false, status: 403, message: "Usuario desactivado de la plataforma. Si querés volver, solicitá la reactivación desde el inicio de sesión" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
auth_router.post(
    "/login",
    login
)

/**
 * @openapi
 * /api/auth/verify-email:
 *   get:
 *     tags: [Auth]
 *     summary: Verificar email del usuario
 *     description: >
 *       Valida el token de verificación recibido por correo y marca el email como verificado.
 *       Se requiere verification_token o su alias verify_email_token en query.
 *     security: []
 *     parameters:
 *       - in: query
 *         name: verification_token
 *         required: false
 *         schema: { type: string }
 *         description: Token de verificación (alias principal).
 *       - in: query
 *         name: verify_email_token
 *         required: false
 *         schema: { type: string }
 *         description: Token de verificación (alias alternativo).
 *     responses:
 *       '200':
 *         description: Usuario verificado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example: { ok: true, status: 200, message: "Usuario verificado exitosamente" }
 *       '400':
 *         description: Token faltante, expirado, inválido o email ya verificado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               token_required:
 *                 value: { ok: false, status: 400, message: "Token de verificación requerido" }
 *               token_expired:
 *                 value: { ok: false, status: 400, message: "El token de verificación expiró" }
 *               token_invalid:
 *                 value: { ok: false, status: 400, message: "Token de verificación inválido" }
 *               already_verified:
 *                 value: { ok: false, status: 400, message: "Tu correo electrónico ya está verificado" }
 *       '403':
 *         description: La cuenta está desactivada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 403, message: "Tu cuenta está desactivada. Contactate con soporte si considerás que es un error" }
 *       '404':
 *         description: Usuario no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 404, message: "Usuario no encontrado" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
auth_router.get(
    "/verify-email",
    verifyEmail
)

/**
 * @openapi
 * /api/auth/verify-email/resend:
 *   post:
 *     tags: [Auth]
 *     summary: Reenviar correo de verificación
 *     description: Reenvía el enlace de verificación al email indicado.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ana@example.com
 *           example: { email: "ana@example.com" }
 *     responses:
 *       '200':
 *         description: Correo de verificación reenviado exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example: { ok: true, status: 200, message: "Correo de verificación reenviado exitosamente" }
 *       '400':
 *         description: Email faltante/inválido, usuario ya verificado o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               email_required:
 *                 value: { ok: false, status: 400, message: "El correo electrónico es requerido" }
 *               invalid_email:
 *                 value: { ok: false, status: 400, message: "El correo electrónico no es válido" }
 *               already_verified:
 *                 value: { ok: false, status: 400, message: "El usuario ya está verificado" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '403':
 *         description: La cuenta está desactivada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 403, message: "Tu cuenta está desactivada. Contactate con soporte si considerás que es un error" }
 *       '404':
 *         description: Usuario no encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 404, message: "Usuario no encontrado" }
 *       '500':
 *         description: No se pudo enviar el correo o error inesperado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               missing_frontend_url:
 *                 value: { ok: false, status: 500, message: "Falta configurar URL_FRONTEND en el servidor" }
 *               internal:
 *                 value: { ok: false, status: 500, message: "Error interno del servidor" }
 */
auth_router.post(
    "/verify-email/resend",
    resendVerificationEmail
)

/**
 * @openapi
 * /api/auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Solicitar restablecimiento de contraseña
 *     description: >
 *       Envía un enlace de restablecimiento si el email está registrado y activo.
 *       Siempre responde 200 para no revelar si el email existe.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ana@example.com
 *           example: { email: "ana@example.com" }
 *     responses:
 *       '200':
 *         description: Respuesta genérica (el enlace se envía solo si el email está registrado y activo)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña"
 *       '400':
 *         description: Email faltante/inválido o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               email_required:
 *                 value: { ok: false, status: 400, message: "El correo electrónico es requerido" }
 *               invalid_email:
 *                 value: { ok: false, status: 400, message: "El correo electrónico no es válido" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '500':
 *         description: Configuración faltante o error inesperado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               missing_frontend_url:
 *                 value: { ok: false, status: 500, message: "Falta configurar URL_FRONTEND en el servidor" }
 *               internal:
 *                 value: { ok: false, status: 500, message: "Error interno del servidor" }
 */
auth_router.post(
    "/forgot-password",
    forgotPassword
)

/**
 * @openapi
 * /api/auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Restablecer contraseña
 *     description: Valida el token de restablecimiento y establece la nueva contraseña.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [reset_token, password]
 *             properties:
 *               reset_token:
 *                 type: string
 *                 example: tok_jwt_reset...
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 description: Mínimo 8 caracteres y máximo 72 bytes.
 *                 example: NuevaContraseña456
 *           example: { reset_token: "tok_jwt_reset...", password: "NuevaContraseña456" }
 *     responses:
 *       '200':
 *         description: Contraseña restablecida correctamente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example: { ok: true, status: 200, message: "Contraseña restablecida correctamente" }
 *       '400':
 *         description: Token o contraseña inválidos, token expirado/usado o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               token_required:
 *                 value: { ok: false, status: 400, message: "El token de restablecimiento es requerido" }
 *               password_required:
 *                 value: { ok: false, status: 400, message: "La contraseña es requerida" }
 *               password_short:
 *                 value: { ok: false, status: 400, message: "La contraseña debe tener al menos 8 caracteres" }
 *               password_long:
 *                 value: { ok: false, status: 400, message: "La contraseña no puede superar los 72 bytes" }
 *               token_expired:
 *                 value: { ok: false, status: 400, message: "El enlace de restablecimiento expiró" }
 *               token_invalid:
 *                 value: { ok: false, status: 400, message: "Token de restablecimiento inválido" }
 *               token_used:
 *                 value: { ok: false, status: 400, message: "El enlace de restablecimiento ya fue utilizado" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '403':
 *         description: La cuenta está desactivada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 403, message: "Tu cuenta está desactivada. Contactate con soporte si considerás que es un error" }
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
auth_router.post(
    "/reset-password",
    resetPassword
)

/* ==================== REACTIVACIÓN DE CUENTA ==================== */

/**
 * @openapi
 * /api/auth/reactivate/request:
 *   post:
 *     tags: [Auth]
 *     summary: Solicitar reactivación de cuenta
 *     description: >
 *       Envía un enlace de reactivación si el email pertenece a una cuenta desactivada.
 *       Siempre responde 200 para no revelar si el email existe o si está activo.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ana@example.com
 *           example: { email: "ana@example.com" }
 *     responses:
 *       '200':
 *         description: Respuesta genérica (el enlace se envía solo a cuentas desactivadas existentes)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               ok: true
 *               status: 200
 *               message: "Si el correo pertenece a una cuenta desactivada, te enviamos un enlace para reactivarla"
 *       '400':
 *         description: Email faltante/inválido o JSON mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               email_required:
 *                 value: { ok: false, status: 400, message: "El correo electrónico es requerido" }
 *               invalid_email:
 *                 value: { ok: false, status: 400, message: "El correo electrónico no es válido" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *       '500':
 *         description: Configuración faltante o error inesperado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               missing_backend_url:
 *                 value: { ok: false, status: 500, message: "Falta configurar URL_BACKEND en el servidor" }
 *               internal:
 *                 value: { ok: false, status: 500, message: "Error interno del servidor" }
 */
// Publica: el token del mail es la credencial
auth_router.post(
    "/reactivate/request",
    requestReactivation
)

/**
 * @openapi
 * /api/auth/reactivate/{reactivation_token}:
 *   get:
 *     tags: [Auth]
 *     summary: Página de confirmación de reactivación (link del mail)
 *     description: >
 *       Muestra un formulario HTML para confirmar la reactivación. No muta nada ni valida el token;
 *       el POST a /api/auth/reactivate consume el token.
 *     security: []
 *     parameters:
 *       - in: path
 *         name: reactivation_token
 *         required: true
 *         schema: { type: string }
 *         description: Token de reactivación recibido por correo.
 *     responses:
 *       '200':
 *         description: Página HTML de confirmación de reactivación
 *         content:
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>...</html>"
 *       '500':
 *         $ref: '#/components/responses/InternalError'
 */
// Link del mail: muestra la pagina de confirmacion (no muta nada)
auth_router.get(
    "/reactivate/:reactivation_token",
    confirmReactivationPage
)

/**
 * @openapi
 * /api/auth/reactivate:
 *   post:
 *     tags: [Auth]
 *     summary: Reactivar cuenta (consume el token)
 *     description: >
 *       Consume el token de reactivación y activa la cuenta.
 *       Acepta JSON (respuesta JSON) o form-urlencoded (respuesta HTML desde el formulario del mail).
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: Se requiere reactivation_token o su alias token.
 *             anyOf:
 *               - required: [reactivation_token]
 *               - required: [token]
 *             properties:
 *               reactivation_token:
 *                 type: string
 *                 example: tok_jwt_reactivate...
 *               token:
 *                 type: string
 *                 description: Alias de reactivation_token.
 *                 example: tok_jwt_reactivate...
 *           example: { reactivation_token: "tok_jwt_reactivate..." }
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             description: Se requiere reactivation_token o su alias token.
 *             anyOf:
 *               - required: [reactivation_token]
 *               - required: [token]
 *             properties:
 *               reactivation_token:
 *                 type: string
 *                 example: tok_jwt_reactivate...
 *               token:
 *                 type: string
 *                 description: Alias de reactivation_token.
 *                 example: tok_jwt_reactivate...
 *     responses:
 *       '200':
 *         description: Cuenta reactivada correctamente (JSON con Content-Type JSON, HTML con form-urlencoded)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example: { ok: true, status: 200, message: "Cuenta reactivada correctamente" }
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>¡Cuenta reactivada!</html>"
 *       '400':
 *         description: Token faltante, expirado, inválido, ya usado o JSON mal formado (con form-urlencoded responde HTML)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               token_required:
 *                 value: { ok: false, status: 400, message: "Token de reactivación requerido" }
 *               token_expired:
 *                 value: { ok: false, status: 400, message: "El enlace de reactivación expiró" }
 *               token_invalid:
 *                 value: { ok: false, status: 400, message: "Token de reactivación inválido" }
 *               token_used:
 *                 value: { ok: false, status: 400, message: "El enlace de reactivación ya fue utilizado" }
 *               already_active:
 *                 value: { ok: false, status: 400, message: "La cuenta ya está activa" }
 *               invalid_json:
 *                 value: { ok: false, status: 400, message: "El cuerpo de la petición no es un JSON válido" }
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>No se pudo reactivar la cuenta</html>"
 *       '500':
 *         description: Error inesperado del servidor (con form-urlencoded responde HTML)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example: { ok: false, status: 500, message: "Error interno del servidor" }
 *           text/html:
 *             schema: { type: string }
 *             example: "<html>No se pudo completar la acción</html>"
 */
// Consume el token y reactiva la cuenta
auth_router.post(
    "/reactivate",
    reactivateAccount
)

export default auth_router
