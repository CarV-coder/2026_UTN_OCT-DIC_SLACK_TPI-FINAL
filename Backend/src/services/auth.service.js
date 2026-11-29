import jwt from "jsonwebtoken"
import ENVIRONMENT from "../config/environment.config.js"
import mailer_transporter from "../config/mailer.config.js"
import user_repository from "../repositories/user.repository.js"
import ServerError from "../utils/error.util.js"
import { compareHash, generateHash } from "../utils/bcrypt.util.js"

const RESET_TOKEN_EXPIRATION = "1h"
const VERIFY_EMAIL_TOKEN_EXPIRATION = "7d"
const MIN_PASSWORD_LENGTH = 8
const MAX_USERNAME_LENGTH = 50
const MAX_EMAIL_LENGTH = 50
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* ==================== EMAIL ==================== */

/*
Genera el token de verificación y envía el correo.
*/
export async function sendVerificationEmail(email) {
    const verify_email_token = jwt.sign(
        { email, purpose: "email_verification" },
        ENVIRONMENT.JWT_SECRET_KEY,
        { expiresIn: VERIFY_EMAIL_TOKEN_EXPIRATION }
    )

    const frontend_url = (ENVIRONMENT.URL_FRONTEND || "").replace(/\/$/, "")
    const backend_url = (ENVIRONMENT.URL_BACKEND || "").replace(/\/$/, "")
    const verify_link = frontend_url
        ? `${frontend_url}/verify-email?verification_token=${encodeURIComponent(verify_email_token)}`
        : `${backend_url}/api/auth/verify-email/${verify_email_token}`

    await mailer_transporter.sendMail({
        to: email,
        from: ENVIRONMENT.GMAIL_USER,
        subject: "Verifica tu cuenta",
        html: `
        <body>
        <h1>Bienvenido a Slack</h1>
        <p>Necesitamos verificar este correo electronico</p>
        <a href="${verify_link}">Click aqui para verificar tu cuenta</a>
        </body>
        `
    })
}

/* ==================== REGISTRO ==================== */

export async function registerUser(username, email, password) {
    if (
        !username || !email || !password
        || typeof username !== "string"
        || typeof email !== "string"
        || typeof password !== "string"
    ) {
        throw new ServerError("Email, password and username is required", 400)
    }

    const trimmed_username = username.trim()
    const trimmed_email = email.trim()

    if (!trimmed_username) {
        throw new ServerError("Username is required", 400)
    }

    if (trimmed_username.length > MAX_USERNAME_LENGTH) {
        throw new ServerError(`Username cannot exceed ${MAX_USERNAME_LENGTH} characters`, 400)
    }

    if (!EMAIL_REGEX.test(trimmed_email)) {
        throw new ServerError("Email is incorrect", 400)
    }

    if (trimmed_email.length > MAX_EMAIL_LENGTH) {
        throw new ServerError(`Email cannot exceed ${MAX_EMAIL_LENGTH} characters`, 400)
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
        throw new ServerError(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`, 400)
    }

    const user_already_exist = await user_repository.getByEmail(trimmed_email)
    if (user_already_exist) {
        throw new ServerError("Email is already used", 400)
    }

    const password_hash = await generateHash(password)
    await user_repository.create(trimmed_username, trimmed_email, password_hash)
    await sendVerificationEmail(trimmed_email)
}

/* ==================== LOGIN ==================== */

/*
Autentica al usuario y devuelve el auth_token firmado.
*/
export async function loginUser(email, password) {
    if (!email || !password || typeof email !== "string" || typeof password !== "string") {
        throw new ServerError("Email and password are required", 400)
    }

    const trimmed_email = email.trim()

    if (!EMAIL_REGEX.test(trimmed_email)) {
        throw new ServerError("Email is incorrect", 400)
    }

    const user = await user_repository.getByEmail(trimmed_email)
    if (!user) {
        throw new ServerError("Invalid email or password", 401)
    }

    const isPasswordValid = await compareHash(password, user.password)
    if (!isPasswordValid) {
        throw new ServerError("Invalid email or password", 401)
    }

    if (!user.activo) {
        throw new ServerError(
            "Usuario desactivado de la plataforma, contactate con soporte si consideras que esto es un error",
            403
        )
    }

    if (!user.email_verificado) {
        throw new ServerError("Email no verificado", 403)
    }

    const auth_token = jwt.sign(
        { id: user._id, name: user.nombre, email: user.email, purpose: "auth" },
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

    if (payload.purpose && payload.purpose !== "email_verification") {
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
        throw new ServerError("Ya estas verificado", 400)
    }

    await user_repository.updateById(user_found._id, { email_verificado: true })
}

/* ==================== REENVIAR VERIFICACIÓN ==================== */

export async function resendEmailVerification(email) {
    if (!email || typeof email !== "string") {
        throw new ServerError("Email is required", 400)
    }

    const trimmed_email = email.trim()

    if (!EMAIL_REGEX.test(trimmed_email)) {
        throw new ServerError("Email is incorrect", 400)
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
        throw new ServerError("Email is required", 400)
    }

    if (!EMAIL_REGEX.test(email)) {
        throw new ServerError("Email is incorrect", 400)
    }

    const user = await user_repository.getByEmail(email)

    if (!user || !user.activo) {
        return { email_sent: false }
    }

    const reset_token = jwt.sign(
        { id: user._id, email: user.email, purpose: "password_reset" },
        ENVIRONMENT.JWT_SECRET_KEY,
        { expiresIn: RESET_TOKEN_EXPIRATION }
    )

    const frontend_url = (ENVIRONMENT.URL_FRONTEND || "").replace(/\/$/, "")
    const reset_link = `${frontend_url}/reset-password?reset_token=${encodeURIComponent(reset_token)}`

    try {
        await mailer_transporter.sendMail({
            to: user.email,
            from: ENVIRONMENT.GMAIL_USER,
            subject: "Restablecé tu contraseña",
            html: `
            <body>
            <h1>Restablecé tu contraseña</h1>
            <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta.</p>
            <a href="${reset_link}">Click aquí para crear una nueva contraseña</a>
            <p>Este enlace expira en 1 hora. Si no solicitaste este cambio, ignorá este correo.</p>
            </body>
            `
        })
    } catch (error) {
        console.error("[requestPasswordReset] Error enviando el mail:", error)
        return { email_sent: false }
    }

    return { email_sent: true }
}

export async function resetPassword(reset_token, new_password) {
    if (!reset_token || typeof reset_token !== "string") {
        throw new ServerError("Reset token is required", 400)
    }

    if (!new_password || typeof new_password !== "string") {
        throw new ServerError("Password is required", 400)
    }

    if (new_password.length < MIN_PASSWORD_LENGTH) {
        throw new ServerError(
            `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`,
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
