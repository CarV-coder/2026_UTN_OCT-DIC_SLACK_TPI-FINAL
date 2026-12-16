import jwt from "jsonwebtoken"
import ENVIRONMENT from "../config/environment.config.js"
import mailer_transporter from "../config/mailer.config.js"
import user_repository from "../repositories/user.repository.js"
import ServerError from "../utils/error.util.js"
import { compareHash, generateHash } from "../utils/bcrypt.util.js"
import { reactivationEmailTemplate, resetPasswordEmailTemplate, verificationEmailTemplate } from "../utils/email-templates.js"

const RESET_TOKEN_EXPIRATION = "1h"
const VERIFY_EMAIL_TOKEN_EXPIRATION = "7d"
const REACTIVATION_TOKEN_EXPIRATION = "1h"
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 100
const MIN_USERNAME_LENGTH = 2
const MAX_USERNAME_LENGTH = 50
const MAX_EMAIL_LENGTH = 50
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function getFrontendBaseUrl() {
    const frontend_url = (ENVIRONMENT.URL_FRONTEND || "").trim().replace(/\/+$/, "")
    if (!frontend_url) {
        throw new ServerError("Falta configurar URL_FRONTEND en el servidor", 500)
    }
    return frontend_url
}

function getBackendBaseUrl() {
    const backend_url = (ENVIRONMENT.URL_BACKEND || "").trim().replace(/\/+$/, "")
    if (!backend_url) {
        throw new ServerError("Falta configurar URL_BACKEND en el servidor", 500)
    }
    return backend_url
}

/* ==================== EMAIL ==================== */

/*
Genera el token de verificación y envía el correo.
*/
export async function sendVerificationEmail(email) {
    const frontend_url = getFrontendBaseUrl()

    const verify_email_token = jwt.sign(
        { email, purpose: "email_verification" },
        ENVIRONMENT.JWT_SECRET_KEY,
        { expiresIn: VERIFY_EMAIL_TOKEN_EXPIRATION }
    )

    const verification_email_url =
        `${frontend_url}/verify-email?verification_token=${encodeURIComponent(verify_email_token)}`

    await mailer_transporter.sendMail(
        {
            to: email,
            from: ENVIRONMENT.GMAIL_USER,
            subject: "Verifica tu cuenta",
            html: verificationEmailTemplate(verification_email_url)
        }
    )
}

/* ==================== REGISTRO ==================== */

export async function registerUser(username, email, password) {
    if (
        !username || !email || !password
        || typeof username !== "string"
        || typeof email !== "string"
        || typeof password !== "string"
    ) {
        throw new ServerError("El correo, la contraseña y el nombre de usuario son requeridos", 400)
    }

    const trimmed_username = username.trim()
    const trimmed_email = email.trim()

    if (!trimmed_username) {
        throw new ServerError("El nombre de usuario es requerido", 400)
    }

    if (trimmed_username.length < MIN_USERNAME_LENGTH) {
        throw new ServerError(`El nombre de usuario debe tener al menos ${MIN_USERNAME_LENGTH} caracteres`, 400)
    }

    if (trimmed_username.length > MAX_USERNAME_LENGTH) {
        throw new ServerError(`El nombre de usuario no puede superar los ${MAX_USERNAME_LENGTH} caracteres`, 400)
    }

    if (!EMAIL_REGEX.test(trimmed_email)) {
        throw new ServerError("El correo electrónico no es válido", 400)
    }

    if (trimmed_email.length > MAX_EMAIL_LENGTH) {
        throw new ServerError(`El correo electrónico no puede superar los ${MAX_EMAIL_LENGTH} caracteres`, 400)
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
        throw new ServerError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`, 400)
    }

    if (password.length > MAX_PASSWORD_LENGTH) {
        throw new ServerError(`La contraseña no puede superar los ${MAX_PASSWORD_LENGTH} caracteres`, 400)
    }

    const user_already_exist = await user_repository.getByEmail(trimmed_email)
    if (user_already_exist) {
        throw new ServerError("El correo electrónico ya está registrado", 400)
    }

    const password_hash = await generateHash(password)
    const user_created = await user_repository.create(trimmed_username, trimmed_email, password_hash)

    /*
    Si el mail falla, borramos el usuario recien creado.
    Sin esto quedaba una cuenta que no podia iniciar sesion (email sin verificar)
    y el registro devolvia 500 igual.
    */
    try {
        await sendVerificationEmail(trimmed_email)
    } catch (error) {
        await user_repository.deleteById(user_created._id)
        console.error("[registerUser] Error enviando el mail de verificacion:", error)
        throw new ServerError("No se pudo enviar el correo de verificación, intenta nuevamente", 500)
    }
}

/* ==================== LOGIN ==================== */

/*
Autentica al usuario y devuelve el auth_token firmado.
*/
export async function loginUser(email, password) {
    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
        throw new ServerError("El correo y la contraseña son requeridos", 400)
    }

    const trimmed_email = email.trim()

    if (!EMAIL_REGEX.test(trimmed_email)) {
        throw new ServerError("El correo electrónico no es válido", 400)
    }

    const user = await user_repository.getByEmailWithPassword(trimmed_email)
    if (!user) {
        throw new ServerError("Correo o contraseña incorrectos", 401)
    }

    const isPasswordValid = await compareHash(password, user.password)
    if (!isPasswordValid) {
        throw new ServerError("Correo o contraseña incorrectos", 401)
    }

    if (!user.activo) {
        throw new ServerError(
            "Usuario desactivado de la plataforma. Si querés volver, solicitá la reactivación desde el inicio de sesión",
            403
        )
    }

    if (!user.email_verificado) {
        throw new ServerError("Tenés que verificar tu correo electrónico antes de iniciar sesión", 403)
    }

    const auth_token = jwt.sign(
        {
            id: user._id,
            name: user.nombre,
            email: user.email,
            purpose: "auth",
            token_version: user.token_version ?? 0
        },
        ENVIRONMENT.JWT_SECRET_KEY,
        { expiresIn: "1d" }
    )

    return auth_token
}

/* ==================== VERIFICAR EMAIL ==================== */

export async function verifyUserEmail(token) {
    if (!token || typeof token !== "string") {
        throw new ServerError("Token de verificación requerido", 400)
    }

    let payload
    try {
        payload = jwt.verify(token, ENVIRONMENT.JWT_SECRET_KEY)
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new ServerError("El token de verificación expiró", 400)
        }
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
            throw new ServerError("Token de verificación inválido", 400)
        }
        throw error
    }

    if (payload.purpose !== "email_verification") {
        throw new ServerError("Token de verificación inválido", 400)
    }

    const user_found = await user_repository.getByEmail(payload.email)
    if (!user_found) {
        throw new ServerError("Usuario no encontrado", 404)
    }

    if (!user_found.activo) {
        throw new ServerError(
            "Usuario esta desactivado de la plataforma, contactate con soporte si consideras que esto es un error",
            403
        )
    }

    if (user_found.email_verificado) {
        throw new ServerError("Tu correo electrónico ya está verificado", 400)
    }

    await user_repository.updateById(user_found._id, { email_verificado: true })
}

/* ==================== REENVIAR VERIFICACIÓN ==================== */

export async function resendEmailVerification(email) {
    if (!email || typeof email !== "string") {
        throw new ServerError("El correo electrónico es requerido", 400)
    }

    const trimmed_email = email.trim()

    if (!EMAIL_REGEX.test(trimmed_email)) {
        throw new ServerError("El correo electrónico no es válido", 400)
    }

    const user_found = await user_repository.getByEmail(trimmed_email)
    if (!user_found) {
        throw new ServerError("Usuario no encontrado", 404)
    }

    if (!user_found.activo) {
        throw new ServerError(
            "Usuario esta desactivado de la plataforma, contactate con soporte si consideras que esto es un error",
            403
        )
    }

    if (user_found.email_verificado) {
        throw new ServerError("El usuario ya está verificado", 400)
    }

    await sendVerificationEmail(user_found.email)
}

/* ==================== RESET DE CONTRASEÑA ==================== */

/*
Envía el mail de restablecimiento.
No revela si el email está registrado o no.
*/
export async function requestPasswordReset(email) {
    if (!email || typeof email !== "string") {
        throw new ServerError("El correo electrónico es requerido", 400)
    }

    const trimmed_email = email.trim()

    if (!EMAIL_REGEX.test(trimmed_email)) {
        throw new ServerError("El correo electrónico no es válido", 400)
    }

    const user = await user_repository.getByEmail(trimmed_email)

    if (!user || !user.activo) {
        return { email_sent: false }
    }

    const frontend_url = getFrontendBaseUrl()

    const reset_password_token = jwt.sign(
        {
            id: user._id,
            email: user.email,
            purpose: "password_reset",
            token_version: user.token_version ?? 0
        },
        ENVIRONMENT.JWT_SECRET_KEY,
        { expiresIn: RESET_TOKEN_EXPIRATION }
    )

    const reset_password_url =
        `${frontend_url}/reset-password?reset_token=${encodeURIComponent(reset_password_token)}`

    await mailer_transporter.sendMail(
        {
            to: user.email,
            from: ENVIRONMENT.GMAIL_USER,
            subject: "Restablece tu contrasena",
            html: resetPasswordEmailTemplate(reset_password_url)
        }
    )
}

export async function resetPassword(reset_token, new_password) {
    if (!reset_token || typeof reset_token !== "string") {
        throw new ServerError("El token de restablecimiento es requerido", 400)
    }

    if (!new_password || typeof new_password !== "string") {
        throw new ServerError("La contraseña es requerida", 400)
    }

    if (new_password.length < MIN_PASSWORD_LENGTH) {
        throw new ServerError(
            `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`,
            400
        )
    }

    if (new_password.length > MAX_PASSWORD_LENGTH) {
        throw new ServerError(
            `La contraseña no puede superar los ${MAX_PASSWORD_LENGTH} caracteres`,
            400
        )
    }

    let token_payload

    try {
        token_payload = jwt.verify(reset_token, ENVIRONMENT.JWT_SECRET_KEY)
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new ServerError("El enlace de restablecimiento expiró", 400)
        }
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
            throw new ServerError("Token de restablecimiento inválido", 400)
        }
        throw error
    }

    if (token_payload.purpose !== "password_reset") {
        throw new ServerError("Token de restablecimiento inválido", 400)
    }

    const user = await user_repository.getById(token_payload.id)

    if (!user || user.email !== token_payload.email) {
        throw new ServerError("Token de restablecimiento inválido", 400)
    }

    /*
    El token es de un solo uso: al restablecer la contraseña se incrementa
    token_version, asi que reutilizar el mismo link deja de funcionar.
    */
    if ((token_payload.token_version ?? 0) !== (user.token_version ?? 0)) {
        throw new ServerError("El enlace de restablecimiento ya fue utilizado", 400)
    }

    if (!user.activo) {
        throw new ServerError(
            "Usuario desactivado de la plataforma, contactate con soporte si consideras que esto es un error",
            403
        )
    }

    const password_hash = await generateHash(new_password)
    await user_repository.updatePasswordById(user._id, password_hash)

    return { user_id: user._id }
}

/* ==================== REACTIVACIÓN DE CUENTA ==================== */

/*
Envia un link de reactivacion solo si el email pertenece a una cuenta
desactivada. El controlador responde siempre lo mismo para no revelar
si la cuenta existe o esta activa.
*/
export async function requestAccountReactivation(email) {
    if (!email || typeof email !== "string") {
        throw new ServerError("El correo electrónico es requerido", 400)
    }

    const trimmed_email = email.trim()

    if (!EMAIL_REGEX.test(trimmed_email)) {
        throw new ServerError("El correo electrónico no es válido", 400)
    }

    const user = await user_repository.getByEmail(trimmed_email)

    if (!user || user.activo) {
        return { email_sent: false }
    }

    const backend_url = getBackendBaseUrl()

    const reactivation_token = jwt.sign(
        {
            id: user._id,
            email: user.email,
            purpose: "account_reactivation",
            token_version: user.token_version ?? 0
        },
        ENVIRONMENT.JWT_SECRET_KEY,
        { expiresIn: REACTIVATION_TOKEN_EXPIRATION }
    )

    const reactivation_url =
        `${backend_url}/api/auth/reactivate/${encodeURIComponent(reactivation_token)}`

    await mailer_transporter.sendMail(
        {
            to: user.email,
            from: ENVIRONMENT.GMAIL_USER,
            subject: "Reactiva tu cuenta",
            html: reactivationEmailTemplate(reactivation_url)
        }
    )

    return { email_sent: true }
}

/*
Consume el token del mail. El link es de un solo uso: al reactivar se
incrementa token_version, por lo que reutilizarlo deja de funcionar.
*/
export async function reactivateAccountByToken(reactivation_token) {
    if (!reactivation_token || typeof reactivation_token !== "string") {
        throw new ServerError("Token de reactivación requerido", 400)
    }

    let token_payload

    try {
        token_payload = jwt.verify(reactivation_token, ENVIRONMENT.JWT_SECRET_KEY)
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new ServerError("El enlace de reactivación expiró", 400)
        }
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.NotBeforeError) {
            throw new ServerError("Token de reactivación inválido", 400)
        }
        throw error
    }

    if (token_payload.purpose !== "account_reactivation") {
        throw new ServerError("Token de reactivación inválido", 400)
    }

    const user = await user_repository.getById(token_payload.id)

    if (!user || user.email !== token_payload.email) {
        throw new ServerError("Token de reactivación inválido", 400)
    }

    if ((token_payload.token_version ?? 0) !== (user.token_version ?? 0)) {
        throw new ServerError("El enlace de reactivación ya fue utilizado", 400)
    }

    if (user.activo) {
        return { user_id: user._id }
    }

    const user_reactivated = await user_repository.reactivateById(user._id)

    if (!user_reactivated) {
        throw new ServerError("La cuenta ya está activa", 400)
    }

    return { user_id: user_reactivated._id }
}
